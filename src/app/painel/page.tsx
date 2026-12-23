"use client";
import clsx from "clsx";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { usePainel } from "@/components/dados-painel";
import { ImagemRemedio, SeloPeriodo } from "@/components/remedio";
import { estiloBotao } from "@/components/estilo";
import { Botao, Vazio } from "@/components/ui";
import { desmarcarDose, marcarDose } from "@/lib/banco";
import { dosesDoDia } from "@/lib/doses";
import { quantidade } from "@/lib/textos";
import { dataLonga, diaDe, horaDe, periodoDe } from "@/lib/tempo";
import type { Dose } from "@/lib/tipos";

function titulo(doses: Dose[], temRemedio: boolean) {
  const faltas = doses.filter((d) => d.situacao === "nao_marcada").length;
  const agora = doses.filter((d) => d.situacao === "agora").length;
  if (!temRemedio) return "Cadastre o primeiro remédio";
  if (faltas) return faltas === 1 ? "1 dose não foi marcada hoje" : `${faltas} doses não foram marcadas hoje`;
  if (agora) return agora === 1 ? "1 dose para tomar agora" : `${agora} doses para tomar agora`;
  return "Tudo em dia até agora";
}

export default function Hoje() {
  const { pessoa, remedios, marcacoes, agora, podeEditar } = usePainel();
  const doses = dosesDoDia(remedios, marcacoes, diaDe(agora), agora);
  const ativos = remedios.filter((r) => !r.encerradoEm);
  const faltou = doses.some((d) => d.situacao === "nao_marcada");
  return (
    <>
      <p className="text-suave first-letter:uppercase">{dataLonga(diaDe(agora))}</p>
      <h1 className="mt-1 text-[2.25rem] sm:text-5xl">{titulo(doses, ativos.length > 0)}</h1>
      {faltou && <p className="mt-4 max-w-prose rounded-controle bg-alerta-fundo p-4"><strong>Não marcada não quer dizer que {pessoa.nome} não tomou.</strong> Pergunte antes de dar outra dose. Na dúvida, fale com o médico ou o farmacêutico.</p>}
      {ativos.length > 0 && podeEditar && <Link href="/pessoa" className={estiloBotao("principal", "mt-6 max-sm:w-full")}>Abrir a tela de {pessoa.nome}<ArrowRight aria-hidden className="size-5" /></Link>}

      <section className="mt-10" aria-labelledby="doses">
        <h2 id="doses" className="mb-4 text-2xl">Doses de hoje</h2>
        {!doses.length ? (
          <Vazio titulo={ativos.length ? "Nenhuma dose hoje" : "Nenhum remédio ainda"} acao={!ativos.length && podeEditar && <Link href="/painel/remedios" className={estiloBotao()}>Adicionar remédio</Link>}>
            {ativos.length ? "Os remédios cadastrados começam no próximo horário." : `Com o remédio e os horários, a tela de ${pessoa.nome} fica pronta para usar.`}</Vazio>
        ) : (
          <ul className="border-b border-linha">{doses.map((d) => {
            const hora = horaDe(d.previstaPara);
            return (
              <li key={d.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-t border-linha py-4">
                <SeloPeriodo periodo={periodoDe(hora)} />
                <div className="flex items-center gap-3"><ImagemRemedio remedio={d.remedio} className="size-11 shrink-0 max-sm:hidden" />
                  <p><strong>{d.remedio.nome}</strong> {d.remedio.dose}<br /><span className="text-base text-suave">{hora}, {quantidade(d.remedio)}{d.marcacao?.autor && `, por ${d.marcacao.por === "pessoa" ? pessoa.nome : d.marcacao.autor}`}</span></p></div>
                <div className="flex flex-col items-end text-right text-base sm:flex-row sm:items-center sm:gap-3">
                  <span className={clsx("font-bold", d.situacao === "marcada" && "flex items-center gap-1 text-certo", d.situacao === "nao_marcada" && "text-alerta", d.situacao === "depois" && "!font-normal text-suave")}>
                    {d.marcacao ? <><Check aria-hidden className="size-5" />{horaDe(d.marcacao.marcadaEm)}<span className="sr-only"> marcada</span></> : { agora: "Agora", depois: "Mais tarde", nao_marcada: "Não marcada", marcada: "" }[d.situacao]}
                  </span>
                  {podeEditar && d.situacao !== "depois" && <Botao variante="discreto" className="!min-h-11" aria-label={`${d.marcacao ? "Desmarcar" : "Marcar como tomada"}: ${d.remedio.nome} das ${hora}`}
                    onClick={() => void (d.marcacao ? desmarcarDose(d.id) : marcarDose(d.remedio.id, d.previstaPara, "familia"))}>{d.marcacao ? "Desmarcar" : "Marcar"}</Botao>}
                </div>
              </li>);
          })}</ul>
        )}
      </section>
    </>
  );
}
