"use client";
import clsx from "clsx";
import { Printer, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { usePainel } from "@/components/dados-painel";
import { ListaEventos } from "@/components/lista-eventos";
import { Botao, Campo, estiloCampo } from "@/components/ui";
import { apagar, gravar, novoId } from "@/lib/banco";
import { horariosAtuais, resumoPorDia } from "@/lib/doses";
import { quantidade } from "@/lib/textos";
import { agoraLocal, dataCurta, diaDe, ultimosDias } from "@/lib/tempo";

const PERIODOS = [7, 14, 30];

export default function Consulta() {
  const { pessoa, remedios, marcacoes, eventos, perguntas, agora, podeEditar } = usePainel();
  const [n, setN] = useState(7);
  const [nova, setNova] = useState("");
  const dias = ultimosDias(diaDe(agora), n);
  const linhas = remedios.map((r) => ({ r, dias: resumoPorDia(r, marcacoes, dias, agora) }))
    .filter((l) => !l.r.encerradoEm || l.dias.some((d) => d.previstas))
    .map((l) => ({ ...l, previstas: l.dias.reduce((s, d) => s + d.previstas, 0), marcadas: l.dias.reduce((s, d) => s + d.marcadas, 0) }));
  const recentes = eventos.filter((e) => diaDe(e.em) >= dias[0]);
  async function adicionar(e: FormEvent) {
    e.preventDefault();
    if (!nova.trim()) return;
    await gravar("perguntas", { id: novoId(), texto: nova.trim(), criadaEm: agoraLocal() }); setNova("");
  }
  return (
    <div className="grid gap-10 print:gap-4">
      <header>
        <h1 className="text-[2.25rem] sm:text-5xl print:text-3xl">Resumo para a consulta</h1>
        <p className="mt-3 text-suave">{pessoa.nome}, de {dataCurta(dias[0])} a {dataCurta(dias.at(-1)!)}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
          <div role="group" aria-label="Período do resumo" className="flex rounded-controle bg-white p-1 ring-1 ring-inset ring-linha">{PERIODOS.map((p) => <button key={p} type="button" aria-pressed={n === p} onClick={() => setN(p)} className="min-h-11 rounded-lg px-4 aria-pressed:bg-tinta aria-pressed:font-bold aria-pressed:text-white">{p} dias</button>)}</div>
          <Botao onClick={() => window.print()}><Printer aria-hidden className="size-5" />Imprimir ou salvar PDF</Botao>
        </div>
      </header>

      <section aria-labelledby="perguntas"><h2 id="perguntas" className="mb-3 text-2xl print:text-xl">Perguntas para o médico</h2>
        {perguntas.length ? <ul>{perguntas.map((p) => <li key={p.id} className="flex items-start justify-between gap-3 border-t border-linha py-3 print:py-1.5"><span className="[overflow-wrap:anywhere]">{p.texto}</span>
          {podeEditar && <button type="button" aria-label={`Apagar pergunta: ${p.texto}`} onClick={() => void apagar("perguntas", p.id)} className="grid size-11 shrink-0 place-items-center rounded-controle text-suave hover:bg-linha/60 print:hidden"><Trash2 aria-hidden className="size-5" /></button>}</li>)}</ul> : <p className="text-suave">Nenhuma pergunta anotada.</p>}
        {podeEditar && <form onSubmit={adicionar} className="mt-3 flex flex-wrap items-end gap-2 print:hidden"><div className="min-w-56 flex-1"><Campo rotulo="Nova pergunta">{(p) => <input {...p} value={nova} maxLength={300} onChange={(e) => setNova(e.target.value)} className={estiloCampo} />}</Campo></div><Botao type="submit" variante="secundario">Adicionar</Botao></form>}
      </section>

      <section aria-labelledby="uso"><h2 id="uso" className="text-2xl print:text-xl">Doses marcadas</h2>
        <p className="mb-4 mt-2 text-base text-suave">Uma dose sem marcação pode ter sido tomada sem registro.</p>
        {linhas.length ? <ul className="border-b border-linha">{linhas.map(({ r, dias: ds, marcadas, previstas }) => (
          <li key={r.id} className="break-inside-avoid border-t border-linha py-4 print:py-2">
            <div className="flex items-start justify-between gap-4"><div><h3 className="text-lg">{r.nome} <span className="font-normal">{r.dose}</span></h3>
              <p className="text-base text-suave">{r.encerradoEm ? `Parou em ${dataCurta(diaDe(r.encerradoEm))}` : `${quantidade(r)} às ${new Intl.ListFormat("pt-BR").format(horariosAtuais(r))}`}</p></div>
              <p className="shrink-0 text-right"><strong className="text-2xl">{marcadas}</strong> de {previstas}</p></div>
            <ol className="mt-3 flex gap-1">{ds.map((d, i) => {
              const cheio = d.previstas > 0 && d.marcadas === d.previstas;
              return <li key={d.dia} className="min-w-0 flex-1"><span className="sr-only">{dataCurta(d.dia)}: {d.previstas ? `${d.marcadas} de ${d.previstas}` : "sem dose no período"}</span>
                <span aria-hidden className={clsx("grid h-8 place-items-center rounded-md text-sm font-bold print:h-6", !d.previstas && "bg-linha/50", cheio && "bg-certo text-white", !cheio && d.previstas > 0 && "border-2 border-dashed border-alerta text-alerta")}>{n === 7 && d.previstas > 0 && `${d.marcadas}/${d.previstas}`}</span>
                {(n === 7 || i % 7 === 0) && <span aria-hidden className="block whitespace-nowrap pt-1 text-center text-sm text-suave">{n === 7 ? dataCurta(d.dia) : d.dia.slice(8)}</span>}</li>;
            })}</ol>
          </li>))}</ul> : <p className="text-suave">Nenhum remédio cadastrado.</p>}
      </section>

      <section aria-labelledby="sintomas"><h2 id="sintomas" className="mb-3 text-2xl print:text-xl">Sintomas e medidas</h2>
        {recentes.length ? <ListaEventos eventos={recentes} nome={pessoa.nome} /> : <p className="text-suave">Nada anotado neste período.</p>}</section>
      <p className="text-base text-suave">Registros feitos por {pessoa.nome} e pela família. Este resumo não faz diagnóstico.</p>
    </div>
  );
}
