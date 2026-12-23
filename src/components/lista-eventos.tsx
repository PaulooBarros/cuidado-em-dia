"use client";
import { Trash2 } from "lucide-react";
import { EVENTO } from "@/lib/textos";
import { dataCurta, diaDe, horaDe } from "@/lib/tempo";
import type { Evento } from "@/lib/tipos";

export function ListaEventos({ eventos, nome, aoApagar }: { eventos: Evento[]; nome: string; aoApagar?: (e: Evento) => void }) {
  return (
    <ul className="border-b border-linha">{eventos.map((e) => (
      <li key={e.id} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] print:grid-cols-[7rem_minmax(0,1fr)_auto] items-start gap-3 border-t border-linha py-4 print:py-1">
        <time dateTime={e.em} className="text-base text-suave"><strong className="text-tinta">{dataCurta(diaDe(e.em))}</strong><br className="print:hidden" /> {horaDe(e.em)}</time>
        <div className="print:flex print:gap-2"><h3 className="text-[1.0625rem]">{EVENTO[e.tipo]}</h3><p className="[overflow-wrap:anywhere]">{e.texto}{e.autor && <span className="text-suave">, por {e.por === "pessoa" ? nome : e.autor}</span>}</p></div>
        {aoApagar && <button type="button" onClick={() => aoApagar(e)} aria-label={`Apagar ${EVENTO[e.tipo]}: ${e.texto}`} className="grid size-11 place-items-center rounded-controle text-suave hover:bg-linha/60 hover:text-tinta"><Trash2 aria-hidden className="size-5" /></button>}
      </li>))}</ul>
  );
}
