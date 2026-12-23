import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import { api, ErroApi } from "./api";
import { apagarTudo, banco, quandoMudar, tabelasDeDados, type Conexao } from "./banco";
import { desempacotar, empacotar } from "./midia";
import { TABELAS, type Mudanca, type Recebida, type RespostaSync } from "./protocolo";

export type EstadoSync = "parado" | "enviando" | "em_dia" | "sem_internet" | "falhou" | "sem_sessao" | "desconectado";
let estado: EstadoSync = "parado";
const ouvintes = new Set<() => void>();
export const lerEstado = () => estado;
export const assinarEstado = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
function mudarEstado(e: EstadoSync) { if (e !== estado) { estado = e; ouvintes.forEach((f) => f()); } }

const LOTE_BYTES = 3_000_000;

async function montarLote() {
  const lote: Mudanca[] = [];
  let bytes = 0;
  for (const p of await banco.fila.orderBy("chave").limit(100).toArray()) {
    const item = await banco.table(p.tabela).get(p.id);
    const dados = !item ? null : p.tabela === "remedios" ? await empacotar(item) : item;
    const tamanho = JSON.stringify(dados).length;
    if (lote.length && bytes + tamanho > LOTE_BYTES) break;
    bytes += tamanho;
    lote.push({ tabela: p.tabela, id: p.id, dados, alteradoEm: p.alteradoEm });
  }
  return lote;
}

async function aplicar(r: RespostaSync, enviadas: Mudanca[]) {
  await banco.transaction("rw", [...tabelasDeDados(), banco.fila, banco.conexao], async () => {
    for (const m of enviadas) {
      const chave = `${m.tabela}/${m.id}`;
      // Se o item mudou de novo durante o envio, continua na fila.
      if ((await banco.fila.get(chave))?.alteradoEm === m.alteradoEm) await banco.fila.delete(chave);
    }
    for (const m of r.mudancas) {
      if (await banco.fila.get(`${m.tabela}/${m.id}`)) continue;
      await (m.dados === null ? banco.table(m.tabela).delete(m.id) : banco.table(m.tabela).put(paraLocal(m)));
    }
    await banco.conexao.update("atual", { cursor: r.cursor, papel: r.papel });
  });
}
function paraLocal(m: Recebida) {
  if (m.tabela === "remedios") return desempacotar(m.dados as Parameters<typeof desempacotar>[0]);
  return m.tabela === "marcacoes" || m.tabela === "eventos" ? { ...(m.dados as object), autor: m.autor } : m.dados;
}

async function rodada() {
  for (;;) {
    const c = await banco.conexao.get("atual");
    if (!c) return mudarEstado("parado");
    const lote = await montarLote();
    if (lote.length) mudarEstado("enviando");
    const r = await api<RespostaSync>("sync", { familiaId: c.familiaId, modo: c.modo, cursor: c.cursor, mudancas: lote });
    if ((await banco.conexao.get("atual"))?.familiaId !== c.familiaId) return;
    await aplicar(r, lote);
    if (!r.mais && !(await banco.fila.count())) return mudarEstado("em_dia");
  }
}

let rodando: Promise<void> | null = null;
let repetir = false;
/** Só uma sincronização por vez, inclusive entre abas. */
export function sincronizar(): Promise<void> {
  if (rodando) { repetir = true; return rodando; }
  const comTrava = () => (navigator.locks ? navigator.locks.request("cuidado-sync", rodada) : rodada());
  rodando = (async () => {
    try {
      do { repetir = false; await comTrava(); } while (repetir);
    } catch (e) {
      const status = e instanceof ErroApi ? e.status : -1;
      if (status === 403) { await apagarTudo(); mudarEstado("desconectado"); } // acesso removido: os dados saem do aparelho
      else mudarEstado(status === 401 ? "sem_sessao" : status === 0 ? "sem_internet" : "falhou");
    } finally { rodando = null; }
  })();
  return rodando;
}

let canal: RealtimeChannel | null = null;
let supabase: ReturnType<typeof createClient> | null = null;
async function escutar(c: Conexao, vivo: () => boolean): Promise<number> {
  const { token, valeS } = await api<{ token: string; valeS: number }>("tempo-real", { familiaId: c.familiaId, modo: c.modo });
  if (!vivo()) return valeS;
  supabase ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  await supabase.realtime.setAuth(token);
  if (!canal && vivo()) {
    canal = supabase.channel(`familia:${c.familiaId}`, { config: { private: true } });
    canal.on("broadcast", { event: "mudou" }, () => void sincronizar()).subscribe((s) => { if (s === "SUBSCRIBED") void sincronizar(); });
  }
  return valeS;
}

/** Liga a sincronização: a cada gravação, ao voltar a internet, ao abrir a tela e quando outro aparelho avisa. */
export function ligar(c: Conexao): () => void {
  let vivo = true;
  let renovar: ReturnType<typeof setTimeout>;
  const tentar = () => { if (document.visibilityState === "visible") void sincronizar(); };
  const passe = async () => {
    let espera = 30;
    try { espera = (await escutar(c, () => vivo)) * 0.8; } catch { /* sem tempo real, a checagem periódica continua */ }
    if (vivo) renovar = setTimeout(passe, espera * 1000);
  };
  quandoMudar(() => void sincronizar());
  void sincronizar(); void passe();
  const relogio = setInterval(tentar, 30_000);
  window.addEventListener("online", tentar);
  document.addEventListener("visibilitychange", tentar);
  return () => {
    vivo = false;
    quandoMudar(() => {}); clearTimeout(renovar); clearInterval(relogio);
    window.removeEventListener("online", tentar);
    document.removeEventListener("visibilitychange", tentar);
    if (canal) { void supabase?.removeChannel(canal); canal = null; }
  };
}

/** Liga o que já existe neste aparelho a uma família recém-criada e envia tudo. */
export async function conectarNova(familiaId: string) {
  const alteradoEm = new Date().toISOString();
  await banco.transaction("rw", [...tabelasDeDados(), banco.fila, banco.conexao], async () => {
    for (const tabela of TABELAS)
      await banco.fila.bulkPut((await banco.table(tabela).toCollection().primaryKeys()).map((id) => ({ chave: `${tabela}/${id}`, tabela, id: String(id), alteradoEm })));
    await banco.conexao.put({ id: "atual", familiaId, modo: "membro", papel: "dono", cursor: 0 });
  });
  await sincronizar();
}
/** Entra em uma família existente: os dados deste aparelho dão lugar aos dela. */
export async function entrarNaFamilia(c: Pick<Conexao, "familiaId" | "modo" | "papel">) {
  await apagarTudo();
  await banco.conexao.put({ id: "atual", cursor: 0, ...c });
  await sincronizar();
}
