import "server-only";
import { createHash } from "node:crypto";
import { sendNotification } from "web-push";
import { dosesParaAvisar, momentoNoFuso, textoDoAviso } from "@/lib/avisos";
import { somarDias } from "@/lib/tempo";
import type { Marcacao, Remedio } from "@/lib/tipos";
import { Recusa } from "./acesso";
import { pool } from "./banco";

type Inscricao = { endpoint: string; chaves: { p256dh: string; auth: string } };
type Familia = { id: string; fuso: string; inscricoes: Inscricao[] };
export type Mensagem = { titulo: string; corpo: string; etiqueta: string };
export type Enviar = (i: Inscricao, m: Mensagem) => Promise<unknown>;

const LOTE = 5;

function remetente(): Enviar {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = process.env;
  if (!publicKey || !privateKey || !subject) throw new Recusa(503, "Avisos não configurados.");
  // TTL curto: um aviso entregue horas depois confunde mais do que ajuda.
  return (i, m) => sendNotification({ endpoint: i.endpoint, keys: i.chaves }, JSON.stringify(m), {
    vapidDetails: { subject, publicKey, privateKey }, TTL: 3600, urgency: "high", topic: m.etiqueta, timeout: 10_000,
  });
}

const status = (e: unknown) => (e as { statusCode?: number } | null)?.statusCode;

async function avisarFamilia(f: Familia, agora: Date, enviar: Enviar) {
  const local = momentoNoFuso(agora, f.fuso);
  const { rows } = await pool.query<{ tabela: string; dados: unknown }>(
    `select tabela, dados - 'foto' - 'audio' as dados from app.registros
     where familia_id = $1 and dados is not null
       and (tabela = 'remedios' or (tabela = 'marcacoes' and dados ->> 'previstaPara' >= $2))`,
    [f.id, somarDias(local.slice(0, 10), -1)]);
  const de = <T>(tabela: string) => rows.filter((r) => r.tabela === tabela).map((r) => r.dados as T);
  const doses = dosesParaAvisar(de<Remedio>("remedios"), de<Marcacao>("marcacoes"), local);
  if (!doses.length) return { doses: 0, enviados: 0, falhas: 0 };

  // A reserva vem antes do envio: se a tarefa rodar em dobro, só uma das execuções recebe cada dose de volta.
  const reserva = await pool.query<{ dose_id: string }>(
    "insert into app.avisos (familia_id, dose_id) select $1, unnest($2::text[]) on conflict do nothing returning dose_id",
    [f.id, doses.map((d) => d.id)]);
  const ids = reserva.rows.map((r) => r.dose_id);
  const novas = doses.filter((d) => ids.includes(d.id));
  if (!novas.length) return { doses: 0, enviados: 0, falhas: 0 };

  // A mesma etiqueta numa nova tentativa substitui o aviso anterior no aparelho, em vez de somar outro.
  const etiqueta = createHash("sha256").update(`${f.id}|${novas[0].id}`).digest("base64url").slice(0, 32);
  const mensagem = { ...textoDoAviso(novas.map((d) => d.previstaPara)), etiqueta };
  const envios = await Promise.allSettled(f.inscricoes.map(async (i) => enviar(i, mensagem)));
  const enviados = envios.filter((e) => e.status === "fulfilled").length;

  // Ninguém recebeu: devolve a reserva e a próxima execução tenta de novo, até o prazo do aviso acabar.
  // Se alguém recebeu, a reserva fica: repetir para todos seria pior do que faltar em um aparelho.
  if (!enviados) await pool.query("delete from app.avisos where familia_id = $1 and dose_id = any($2)", [f.id, ids]);

  const vencidas = f.inscricoes.filter((_, n) => {
    const e = envios[n];
    return e.status === "rejected" && [404, 410].includes(status(e.reason) ?? 0);
  });
  if (vencidas.length) await pool.query("delete from app.inscricoes_push where endpoint = any($1)", [vencidas.map((i) => i.endpoint)]);

  const falhas = envios.length - enviados - vencidas.length;
  if (falhas) console.error("avisos: envios com falha", falhas, envios.flatMap((e) => (e.status === "rejected" ? [status(e.reason) ?? "rede"] : [])).join());
  return { doses: enviados ? novas.length : 0, enviados, falhas };
}

/** Roda a cada poucos minutos. Um erro em uma família não impede o aviso das outras. */
export async function verificarAvisos({ agora = new Date(), enviar = remetente() }: { agora?: Date; enviar?: Enviar } = {}) {
  const { rows: familias } = await pool.query<Familia>(
    `select f.id, f.fuso, json_agg(json_build_object('endpoint', i.endpoint, 'chaves', i.chaves)) as inscricoes
     from app.familias f
     join app.membros m on m.familia_id = f.id and m.receber_avisos
     join app.inscricoes_push i on i.usuario_id = m.usuario_id
     group by f.id`);
  const total = { familias: familias.length, doses: 0, enviados: 0, falhas: 0, erros: 0 };
  for (let n = 0; n < familias.length; n += LOTE) {
    for (const r of await Promise.allSettled(familias.slice(n, n + LOTE).map((f) => avisarFamilia(f, agora, enviar)))) {
      if (r.status === "rejected") {
        total.erros++;
        console.error("avisos: erro em uma família", r.reason instanceof Error ? r.reason.message : "desconhecido");
        continue;
      }
      total.doses += r.value.doses;
      total.enviados += r.value.enviados;
      total.falhas += r.value.falhas;
    }
  }
  return total;
}
