"use client";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { banco, carregarExemplo } from "@/lib/banco";
import { idDaDose } from "@/lib/doses";
import { criarExemplo } from "@/lib/exemplo";
import { useDados } from "@/lib/ganchos";
import { PERIODO } from "@/lib/textos";
import type { Marcacao, Periodo } from "@/lib/tipos";
import { FUNDO, IconePeriodo } from "./remedio";
import { TelaPessoa } from "./tela-pessoa";
import { Botao } from "./ui";

const HORA: Record<Periodo, string> = { manha: "08:10", tarde: "13:10", noite: "20:10" };

/** A mesma tela do produto, com dados em memória. Nada é gravado aqui. */
export function Demonstracao() {
  const [periodo, setPeriodo] = useState<Periodo>("manha");
  return (
    <div className="mx-auto w-full max-w-[23.5rem]">
      <div role="group" aria-label="Período do dia na demonstração" className="mb-4 flex justify-center gap-2">
        {(Object.keys(HORA) as Periodo[]).map((p) => <button key={p} type="button" aria-pressed={p === periodo} onClick={() => setPeriodo(p)}
          className={clsx("flex min-h-11 items-center gap-2 rounded-full px-4 text-base", p === periodo ? [FUNDO[p], "font-bold"] : "ring-1 ring-inset ring-campo hover:bg-white")}><IconePeriodo periodo={p} className="size-5" />{PERIODO[p]}</button>)}
      </div>
      <div className="overflow-hidden rounded-[2.75rem] border-[10px] border-tinta bg-tinta"><div className="grid h-[41rem] overflow-y-auto rounded-[2rem]"><Aparelho key={periodo} hora={HORA[periodo]} /></div></div>
      <p className="mt-3 text-center text-base text-suave">Toque para usar. Exemplo fictício.</p>
    </div>
  );
}
function Aparelho({ hora }: { hora: string }) {
  const agora = `2026-03-10T${hora}`;
  const exemplo = useMemo(() => criarExemplo(agora), [agora]);
  const [marcacoes, setMarcacoes] = useState<Marcacao[]>(exemplo.marcacoes);
  return <TelaPessoa Titulo="h2" pessoa={exemplo.pessoa} remedios={exemplo.remedios} marcacoes={marcacoes} agora={agora} aoSentir={() => {}}
    aoMarcar={(d) => setMarcacoes((m) => [...m, { id: idDaDose(d.remedio.id, d.previstaPara), remedioId: d.remedio.id, previstaPara: d.previstaPara, marcadaEm: agora, por: "pessoa" }])}
    aoDesmarcar={(id) => setMarcacoes((m) => m.filter((x) => x.id !== id))} />;
}

export function BotaoExemplo() {
  const rota = useRouter();
  const dados = useDados();
  const [erro, setErro] = useState(false);
  const real = dados?.pessoa && !dados.pessoa.exemplo;
  return (
    <div>
      <Botao variante="secundario" onClick={async () => {
        try {
          const atual = await banco.pessoa.get("principal"); // nunca sobrescreve um cadastro real
          if (!atual || atual.exemplo) await carregarExemplo();
          rota.push("/painel");
        } catch { setErro(true); }
      }}>{real ? "Abrir meu painel" : "Ver painel de exemplo"}</Botao>
      {erro && <p role="alert" className="mt-2 font-bold text-alerta">Este navegador bloqueou o armazenamento. Saia do modo anônimo e tente de novo.</p>}
    </div>
  );
}
