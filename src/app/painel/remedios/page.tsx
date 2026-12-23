"use client";
import { AudioLines, Plus, ScanText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { usePainel } from "@/components/dados-painel";
import { estiloBotao } from "@/components/estilo";
import { FormRemedio, type DaReceita } from "@/components/form-remedio";
import { LerReceita } from "@/components/ler-receita";
import { ImagemRemedio } from "@/components/remedio";
import { Botao, Janela, Vazio } from "@/components/ui";
import { useTemVozPt } from "@/lib/ganchos";
import { gravar } from "@/lib/banco";
import { horariosAtuais } from "@/lib/doses";
import { quantidade } from "@/lib/textos";
import { agoraLocal } from "@/lib/tempo";
import type { Remedio } from "@/lib/tipos";

export default function Remedios() {
  const { remedios, pessoa, podeEditar, conexao } = usePainel();
  const temVoz = useTemVozPt();
  const [aberto, setAberto] = useState<Remedio | "novo" | null>(null);
  const [parar, setParar] = useState<Remedio | null>(null);
  const [lendo, setLendo] = useState(false);
  const [receita, setReceita] = useState<DaReceita | null>(null);
  const ativos = remedios.filter((r) => !r.encerradoEm).sort((a, b) => a.nome.localeCompare(b.nome));
  const novo = <div className="flex flex-wrap gap-2"><Botao variante="secundario" onClick={() => setLendo(true)}><ScanText aria-hidden className="size-5" />Ler receita</Botao><Botao onClick={() => setAberto("novo")}><Plus aria-hidden className="size-5" />Adicionar remédio</Botao></div>;
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h1 className="text-[2.25rem] sm:text-5xl">Remédios</h1>{podeEditar && ativos.length > 0 && novo}</div>
      {!temVoz && ativos.some((r) => !r.audio) && <p className="mb-8 max-w-prose rounded-controle bg-alerta-fundo p-4"><strong>Este aparelho não tem voz em português.</strong> Edite cada remédio e grave a sua voz. Sem isso, {pessoa.nome} não ouve a explicação.</p>}
      {!ativos.length ? <Vazio titulo="Comece pela receita" acao={podeEditar && novo}>Tenha a receita ou as caixas por perto. Uma foto de cada remédio ajuda {pessoa.nome} a reconhecer.</Vazio> : (
        <ul className="border-b border-linha">{ativos.map((r) => (
          <li key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-1 border-t border-linha py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <ImagemRemedio remedio={r} className="size-20" />
            <div><h2 className="text-xl">{r.nome} <span className="font-normal">{r.dose}</span></h2>
              <p className="mt-1 text-suave">{quantidade(r)} às {new Intl.ListFormat("pt-BR").format(horariosAtuais(r))}</p>
              {r.audio && <p className="mt-1 flex items-center gap-1.5 text-base"><AudioLines aria-hidden className="size-5" />Com a sua voz</p>}</div>
            {podeEditar && <div className="flex gap-1 max-sm:col-start-2 max-sm:-ml-2"><Botao variante="discreto" onClick={() => setAberto(r)} aria-label={`Editar ${r.nome}`}>Editar</Botao><Botao variante="discreto" onClick={() => setParar(r)} aria-label={`Parar de usar ${r.nome}`}>Parar</Botao></div>}
          </li>))}</ul>
      )}
      <Janela aberta={!!aberto} aoMudar={(v) => !v && setAberto(null)} titulo={aberto === "novo" ? "Novo remédio" : "Editar remédio"}>
        {aberto && <FormRemedio remedio={aberto === "novo" ? undefined : aberto} aoSalvar={() => { setAberto(null); toast.success("Remédio salvo"); }} />}
      </Janela>
      <Janela aberta={lendo} aoMudar={setLendo} titulo="Ler a receita">
        {conexao ? <LerReceita familiaId={conexao.familiaId} aoEscolher={(rascunho, origem) => setReceita({ rascunho, ...origem })} />
          : <div className="grid justify-items-start gap-5"><p>A leitura usa a internet e precisa da sua conta. Você também pode cadastrar à mão, sem conta.</p><Link href="/familias" className={estiloBotao()}>Conectar a família</Link></div>}
        {/* Fica dentro da leitura para a lista continuar aberta entre um remédio e outro. */}
        <Janela aberta={!!receita} aoMudar={(v) => !v && setReceita(null)} titulo="Conferir e cadastrar" descricao="Compare cada campo com a receita. O que ficou em branco precisa ser preenchido por você.">
          {receita && <FormRemedio receita={receita} aoSalvar={() => { setReceita(null); toast.success("Remédio salvo"); }} />}
        </Janela>
      </Janela>
      <Janela aberta={!!parar} aoMudar={(v) => !v && setParar(null)} titulo={`Parar ${parar?.nome ?? ""}?`} descricao="O remédio sai da agenda a partir de agora, e o histórico continua no resumo da consulta. Só pare um tratamento com orientação do médico.">
        <div className="flex flex-wrap justify-end gap-2"><Botao variante="secundario" onClick={() => setParar(null)}>Manter</Botao>
          <Botao variante="perigo" onClick={async () => {
            const r = parar!; await gravar("remedios", { ...r, encerradoEm: agoraLocal() }); setParar(null);
            toast(`${r.nome} saiu da agenda`, { action: { label: "Desfazer", onClick: () => void gravar("remedios", { ...r, encerradoEm: undefined }) } });
          }}>Parar remédio</Botao></div>
      </Janela>
    </>
  );
}
