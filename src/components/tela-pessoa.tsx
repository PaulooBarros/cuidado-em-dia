"use client";
import clsx from "clsx";
import { Check, Clock, Frown, Meh, Phone, Smile, Undo2, Volume2, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { dosesDaJanela, proximaDose } from "@/lib/doses";
import { fraseDoRemedio, PERIODO, quantidade } from "@/lib/textos";
import { horaDe, periodoDe } from "@/lib/tempo";
import type { Dose, Marcacao, Momento, Pessoa, Remedio } from "@/lib/tipos";
import { falar } from "@/lib/voz";
import { FUNDO, IconePeriodo, QuantidadeVisual } from "./remedio";

type Passo = "remedio" | "sentir" | "onde" | "ajuda" | "anotado";
type Props = {
  pessoa: Pessoa; remedios: Remedio[]; marcacoes: Marcacao[]; agora: Momento;
  aoMarcar: (d: Dose) => void; aoDesmarcar: (id: string) => void; aoSentir: (texto: string) => void;
  Titulo?: "h1" | "h2";
};
const FRASE = {
  sentir: "Como você está? Toque no rosto.",
  onde: "Onde está ruim? Toque na parte do corpo.",
  ajuda: "Anotei. Se for forte, ou se precisar de ajuda agora, toque no botão vermelho.",
  anotado: "Obrigado. Está anotado.",
};
const ROSTOS: [string, LucideIcon][] = [["Bem", Smile], ["Mais ou menos", Meh], ["Mal", Frown]];

function Redondo({ rotulo, icone: I, aoTocar }: { rotulo: string; icone: LucideIcon; aoTocar: () => void }) {
  return (
    <button type="button" onClick={aoTocar} aria-label={rotulo} className="grid size-[4.5rem] shrink-0 place-items-center rounded-full bg-white text-tinta transition-transform duration-150 active:scale-95">
      <I aria-hidden className="size-9" strokeWidth={2.25} />
    </button>
  );
}

function Corpo({ aoEscolher }: { aoEscolher: (parte: string) => void }) {
  const parte = (nome: string, classe: string) => (
    <button key={nome + classe} type="button" onClick={() => aoEscolher(nome)} className={clsx("grid place-items-center bg-white text-base font-bold text-tinta transition-transform duration-150 active:scale-95", classe)}>{nome}</button>
  );
  return (
    <div className="grid justify-items-center gap-1.5">
      {parte("cabeça", "size-24 rounded-full")}
      <div className="flex gap-1.5">
        {parte("braço", "h-40 w-16 rounded-l-[2rem] rounded-r-lg")}
        <div className="grid gap-1.5">{parte("peito", "h-[4.75rem] w-32 rounded-lg")}{parte("barriga", "h-[4.75rem] w-32 rounded-lg")}</div>
        <button type="button" onClick={() => aoEscolher("braço")} aria-label="outro braço" className="h-40 w-16 rounded-l-lg rounded-r-[2rem] bg-white transition-transform duration-150 active:scale-95" />
      </div>
      {parte("pernas", "h-28 w-32 rounded-b-[2rem] rounded-t-lg")}
    </div>
  );
}

export function TelaPessoa({ pessoa, remedios, marcacoes, agora, aoMarcar, aoDesmarcar, aoSentir, Titulo = "h1" }: Props) {
  const [passo, setPasso] = useState<Passo>("remedio");
  const [adiadas, setAdiadas] = useState<string[]>([]);
  const [ultima, setUltima] = useState<string | null>(null);

  const periodo = periodoDe(horaDe(agora));
  const janela = dosesDaJanela(remedios, marcacoes, agora);
  const pendentes = janela.filter((d) => !d.marcacao);
  const escolher = (fora: string[], feita?: string) => pendentes.find((d) => d.id !== feita && !fora.includes(d.id));
  const atual = escolher(adiadas);
  const proxima = proximaDose(remedios, marcacoes, agora);

  function dizerRemedio(dose?: Dose, faltam = pendentes.length) {
    if (dose) return falar(fraseDoRemedio(dose.remedio, periodo), dose.remedio.audio);
    falar(faltam ? "Ainda falta remédio. Toque no relógio para ver."
      : janela.length ? "Você já tomou os remédios de agora. Não precisa tomar de novo." : "Não tem remédio agora. Pode descansar.");
  }
  function ir(p: Passo) {
    setPasso(p); setUltima(null);
    if (p === "remedio") dizerRemedio(atual); else falar(FRASE[p]);
  }
  function tomei(d: Dose) {
    aoMarcar(d); setUltima(d.id);
    dizerRemedio(escolher(adiadas, d.id), pendentes.length - 1);
  }
  function depois(d: Dose) {
    const fora = [...adiadas, d.id];
    setAdiadas(fora); setUltima(null); dizerRemedio(escolher(fora));
  }

  const desfazer = ultima && <Redondo rotulo="Desfazer, ainda não tomei" icone={Undo2} aoTocar={() => {
    const dose = janela.find((d) => d.id === ultima);
    aoDesmarcar(ultima); setUltima(null); dizerRemedio(dose, 1);
  }} />;
  const titulo = "text-[2rem]";

  return (
    <div className={clsx("flex min-h-full flex-col items-center gap-5 p-5 text-center transition-colors duration-200", FUNDO[periodo])}>
      <div className="flex w-full max-w-md items-center justify-between">
        <span className="flex items-center gap-3"><IconePeriodo periodo={periodo} className="size-14" /><span className="text-xl font-bold">{PERIODO[periodo]}</span></span>
        <Redondo rotulo="Ouvir" icone={Volume2} aoTocar={() => (passo === "remedio" ? dizerRemedio(atual) : falar(FRASE[passo]))} />
      </div>

      <div className="flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5" aria-live="polite">
        {passo === "remedio" && atual && (
          <>
            <div className="w-full rounded-toque bg-white px-4 pb-6 pt-7 text-tinta">
              <div className="grid min-h-40 place-items-center"><QuantidadeVisual remedio={atual.remedio} /></div>
              <Titulo className={clsx(titulo, "mt-3")}>{quantidade(atual.remedio)}</Titulo>
              <p className="mt-1 text-lg">{atual.remedio.nome} {atual.remedio.dose}</p>
            </div>
            <button type="button" onClick={() => tomei(atual)} className="grid min-h-32 w-full place-items-center content-center gap-1 rounded-toque bg-certo text-2xl font-bold text-white transition-transform duration-150 active:scale-[.98]">
              <Check aria-hidden className="size-14" strokeWidth={3} />Já tomei
            </button>
          </>
        )}
        {passo === "remedio" && !atual && (
          <>
            <div className={clsx("grid w-full justify-items-center gap-4 rounded-toque bg-white px-4 py-9", pendentes.length ? "text-alerta" : "text-certo")}>
              {pendentes.length ? <Clock aria-hidden className="size-32" /> : <Check aria-hidden className="size-32" strokeWidth={2.5} />}
              <Titulo className={titulo}>{pendentes.length ? "Ainda falta" : janela.length ? "Já tomou tudo" : "Nada para tomar agora"}</Titulo>
              {!pendentes.length && proxima && <p className="text-lg text-tinta">Próximo remédio às {horaDe(proxima.previstaPara)}</p>}
            </div>
            {pendentes.length > 0
              ? <button type="button" onClick={() => { setAdiadas([]); dizerRemedio(pendentes[0]); }} className="flex min-h-24 w-full items-center justify-center gap-3 rounded-toque bg-alerta text-2xl font-bold text-white"><Clock aria-hidden className="size-9" />Ver remédio</button>
              : <button type="button" onClick={() => ir("sentir")} className="flex min-h-24 w-full items-center justify-center gap-3 rounded-toque bg-white text-xl font-bold text-tinta"><Smile aria-hidden className="size-11" /><Frown aria-hidden className="size-11" />Como estou</button>}
          </>
        )}
        {passo === "sentir" && (
          <><Titulo className={titulo}>Como você está?</Titulo>
            <div className="grid w-full gap-3">{ROSTOS.map(([nome, I]) => (
              <button key={nome} type="button" onClick={() => { if (nome === "Mal") return ir("onde"); aoSentir(nome); ir("anotado"); }} className="flex min-h-28 items-center gap-5 rounded-toque bg-white px-7 text-left text-xl font-bold text-tinta"><I aria-hidden className="size-16 shrink-0" />{nome}</button>
            ))}</div></>
        )}
        {passo === "onde" && <><Titulo className={titulo}>Onde está ruim?</Titulo><Corpo aoEscolher={(p) => { aoSentir(`Mal: ${p}`); ir("ajuda"); }} /></>}
        {passo === "ajuda" && (
          <><Titulo className={titulo}>Está anotado</Titulo><p className="text-lg">Se for forte ou precisar de ajuda agora, ligue.</p>
            <a href="tel:192" className="flex min-h-28 w-full items-center justify-center gap-4 rounded-toque bg-urgente text-3xl font-bold text-white ring-4 ring-white"><Phone aria-hidden className="size-10" />SAMU 192</a>
            {pessoa.contatoTelefone && <a href={`tel:${pessoa.contatoTelefone.replace(/[^\d+]/g, "")}`} className="flex min-h-24 w-full items-center justify-center gap-4 rounded-toque bg-white text-2xl font-bold text-tinta"><Phone aria-hidden className="size-8" />{pessoa.contatoNome || "Família"}</a>}</>
        )}
        {passo === "anotado" && <div className="grid w-full justify-items-center gap-3 rounded-toque bg-white py-9 text-certo"><Check aria-hidden className="size-32" strokeWidth={2.5} /><Titulo className={titulo}>Está anotado</Titulo></div>}
      </div>

      <div className="flex min-h-[4.5rem] items-center justify-center gap-6">
        {passo !== "remedio" && <Redondo rotulo="Voltar aos remédios" icone={Undo2} aoTocar={() => ir("remedio")} />}
        {passo === "remedio" && <>
          {desfazer}
          {janela.length > 0 && <span role="img" aria-label={`${janela.length - pendentes.length} de ${janela.length} tomados`} className="flex gap-2.5">{janela.map((d) => <i key={d.id} className={clsx("size-5 rounded-full border-[3px] border-current", d.marcacao && "bg-current")} />)}</span>}
          {atual && <Redondo rotulo="Tomar depois" icone={Clock} aoTocar={() => depois(atual)} />}
        </>}
      </div>
    </div>
  );
}
