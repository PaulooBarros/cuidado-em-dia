"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { usePainel } from "@/components/dados-painel";
import { ListaEventos } from "@/components/lista-eventos";
import { Botao, Campo, estiloCampo, Vazio } from "@/components/ui";
import { apagar, gravar, registrarEvento } from "@/lib/banco";
import { EVENTO } from "@/lib/textos";
import type { TipoEvento } from "@/lib/tipos";

const EXEMPLO: Partial<Record<TipoEvento, string>> = { pressao: "Ex.: 12 por 8", glicemia: "Ex.: 110 em jejum", observacao: "Ex.: dormiu mal e acordou com dor no joelho" };

export default function Diario() {
  const { eventos, pessoa, podeEditar } = usePainel();
  const [tipo, setTipo] = useState<TipoEvento>("observacao");
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return setErro("Escreva o que você quer registrar.");
    try { await registrarEvento({ tipo, texto: texto.trim(), por: "familia" }); setTexto(""); setErro(""); toast.success("Anotado"); }
    catch { setErro("Não foi possível salvar. O texto continua aqui para você tentar de novo."); }
  }
  return (
    <>
      <h1 className="text-[2.25rem] sm:text-5xl">Diário</h1>
      <p className="mt-3 text-suave">O que você anota aqui aparece no resumo da consulta.</p>
      {podeEditar && <form onSubmit={salvar} noValidate className="mt-7 grid gap-5 rounded-painel bg-white p-5 sm:p-6">
        <Campo rotulo="Tipo">{(p) => <select {...p} value={tipo} onChange={(e) => setTipo(e.target.value as TipoEvento)} className={estiloCampo}>{(["observacao", "pressao", "glicemia"] as const).map((t) => <option key={t} value={t}>{EVENTO[t]}</option>)}</select>}</Campo>
        <Campo rotulo="O que aconteceu" ajuda={EXEMPLO[tipo]} erro={erro}>{(p) => <textarea {...p} rows={2} maxLength={400} value={texto} onChange={(e) => setTexto(e.target.value)} className={estiloCampo} />}</Campo>
        <Botao type="submit" className="justify-self-start max-sm:w-full">Anotar</Botao>
      </form>}
      <section className="mt-10" aria-labelledby="registros"><h2 id="registros" className="mb-4 text-2xl">Registros</h2>
        {eventos.length ? <ListaEventos eventos={eventos} nome={pessoa.nome} aoApagar={!podeEditar ? undefined : async (e) => { await apagar("eventos", e.id); toast("Registro apagado", { action: { label: "Desfazer", onClick: () => void gravar("eventos", e) } }); }} />
          : <Vazio titulo="Nada anotado ainda">Quando {pessoa.nome} tocar em um rosto para dizer como está, o registro também aparece aqui.</Vazio>}</section>
    </>
  );
}
