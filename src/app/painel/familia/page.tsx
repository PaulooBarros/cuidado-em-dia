"use client";
import { Smartphone, UserPlus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AtivarAvisos } from "@/components/ativar-avisos";
import { Convidar } from "@/components/convidar";
import { usePainel } from "@/components/dados-painel";
import { estiloBotao } from "@/components/estilo";
import { Botao, Carregando, estiloCampo, Janela } from "@/components/ui";
import { api, ErroApi } from "@/lib/api";
import { PAPEIS, PAPEL_EXPLICA, PAPEL_NOME, type Papel } from "@/lib/protocolo";
import { sincronizar } from "@/lib/sincronia";

type Membro = { id: string; nome: string; papel: Papel; receberAvisos: boolean; voce: boolean };
type Grupo = { papel: Papel; membros: Membro[]; aparelhos: { id: string; criadoEm: string; vistoEm: string }[] };
const quando = (d: string) => new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

export default function Familia() {
  const { conexao, pessoa } = usePainel();
  return (
    <>
      <h1 className="text-[2.25rem] sm:text-5xl">Família</h1>
      {conexao ? <Conectada familiaId={conexao.familiaId} /> : (
        <div className="mt-4 grid max-w-prose justify-items-start gap-5">
          <p className="text-suave">Hoje o cuidado de {pessoa.nome} está só neste aparelho.</p>
          <h2 className="mt-4 text-2xl">Com a família conectada</h2>
          <ul className="list-disc space-y-2 pl-6"><li>{pessoa.nome} marca no celular dela ou dele, e você vê na hora.</li><li>Outras pessoas ajudam, e cada marcação mostra quem fez.</li><li>Tudo continua funcionando sem internet e é enviado quando ela voltar.</li></ul>
          <Link href="/familias" className={estiloBotao("principal", "mt-2")}>Conectar a família</Link>
        </div>)}
    </>
  );
}

function Conectada({ familiaId }: { familiaId: string }) {
  const { pessoa } = usePainel();
  const [grupo, setGrupo] = useState<Grupo>();
  const [erro, setErro] = useState("");
  const [convite, setConvite] = useState<"membro" | "aparelho" | null>(null);
  const [remover, setRemover] = useState<{ corpo: object; titulo: string; texto: string; sair?: boolean } | null>(null);
  const carregar = useCallback(() => api<Grupo>(`familias/${familiaId}`).then((g) => { setGrupo(g); setErro(""); }, (e: ErroApi) => setErro(e.message)), [familiaId]);
  useEffect(() => { void carregar(); }, [carregar]);
  async function alterar(metodo: "PATCH" | "DELETE", corpo: object, ok: string) {
    try { await api(`familias/${familiaId}`, corpo, metodo); toast.success(ok); await carregar(); }
    catch (e) { toast.error((e as ErroApi).message); }
  }
  if (!grupo) return <div className="mt-8">{erro ? <div className="grid justify-items-start gap-4"><p role="alert" className="font-bold text-alerta">{erro}</p><Botao variante="secundario" onClick={() => void carregar()}>Tentar de novo</Botao></div> : <Carregando />}</div>;
  const dono = grupo.papel === "dono";
  return (
    <div className="mt-8 grid gap-12">
      <section aria-labelledby="pessoas"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="pessoas" className="text-2xl">Quem cuida</h2>{dono && <Botao onClick={() => setConvite("membro")}><UserPlus aria-hidden className="size-5" />Convidar</Botao>}</div>
        <ul className="border-b border-linha">{grupo.membros.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-linha py-4">
            <div className="min-w-40 flex-1"><p><strong>{m.nome}</strong>{m.voce && " (você)"}</p><p className="text-base text-suave">{PAPEL_EXPLICA[m.papel]}</p></div>
            <div className="flex items-center gap-1">{dono
              ? <select aria-label={`Papel de ${m.nome}`} value={m.papel} onChange={(e) => void alterar("PATCH", { usuarioId: m.id, papel: e.target.value }, "Papel alterado").then(() => sincronizar())} className={`${estiloCampo} !w-auto`}>{PAPEIS.map((p) => <option key={p} value={p}>{PAPEL_NOME[p]}</option>)}</select>
              : <span className="text-base">{PAPEL_NOME[m.papel]}</span>}
              {(dono || m.voce) && <Botao variante="discreto" aria-label={m.voce ? "Sair da família" : `Remover ${m.nome}`} onClick={() => setRemover({ corpo: { usuarioId: m.id }, sair: m.voce, titulo: m.voce ? "Sair da família?" : `Remover ${m.nome}?`, texto: m.voce ? "Os dados saem deste aparelho. Para voltar, você vai precisar de um novo convite." : "Essa pessoa perde o acesso agora. O que ela já registrou continua no histórico." })}>{m.voce ? "Sair" : "Remover"}</Botao>}</div>
          </li>))}</ul></section>

      <section aria-labelledby="aparelhos"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="aparelhos" className="text-2xl">Celular de {pessoa.nome}</h2>{grupo.papel !== "leitor" && <Botao variante={grupo.aparelhos.length ? "secundario" : "principal"} onClick={() => setConvite("aparelho")}><Smartphone aria-hidden className="size-5" />Conectar celular</Botao>}</div>
        {grupo.aparelhos.length ? <ul className="border-b border-linha">{grupo.aparelhos.map((a) => <li key={a.id} className="flex items-center justify-between gap-3 border-t border-linha py-4"><p>Conectado em {quando(a.criadoEm)}<br /><span className="text-base text-suave">Última conexão: {quando(a.vistoEm)}</span></p>{grupo.papel !== "leitor" && <Botao variante="discreto" onClick={() => setRemover({ corpo: { aparelhoId: a.id }, titulo: "Desconectar este celular?", texto: "Ele deixa de mostrar os remédios. Faça isso se o celular foi perdido ou trocado." })}>Desconectar</Botao>}</li>)}</ul>
          : <p className="border-t border-linha pt-5 text-suave">Nenhum celular conectado. Com o celular na mão, basta apontar a câmera para um código.</p>}</section>

      <AtivarAvisos familiaId={familiaId} receberAvisos={grupo.membros.find((m) => m.voce)?.receberAvisos ?? false} aoMudar={() => void carregar()} />

      {convite && <Convidar familiaId={familiaId} tipo={convite} nome={pessoa.nome} aoFechar={() => { setConvite(null); void carregar(); }} />}
      <Janela aberta={!!remover} aoMudar={(v) => !v && setRemover(null)} titulo={remover?.titulo ?? ""} descricao={remover?.texto}>
        <div className="flex flex-wrap justify-end gap-2"><Botao variante="secundario" onClick={() => setRemover(null)}>Cancelar</Botao><Botao variante="perigo" onClick={async () => {
          const r = remover!; setRemover(null);
          if (r.sair) await sincronizar();
          await alterar("DELETE", r.corpo, r.sair ? "Você saiu da família" : "Acesso removido");
          if (r.sair) await sincronizar();
        }}>Confirmar</Botao></div></Janela>
    </div>
  );
}
