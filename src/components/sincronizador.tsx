"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, CloudOff, RefreshCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { banco } from "@/lib/banco";
import { useEstadoSync, usePendentes } from "@/lib/ganchos";
import { ligar } from "@/lib/sincronia";

export function Sincronizador() {
  const chave = useLiveQuery(async () => {
    const c = await banco.conexao.get("atual");
    return c ? `${c.modo}/${c.familiaId}` : null;
  });
  useEffect(() => {
    if (!chave) return;
    let desligar: (() => void) | undefined, saiu = false;
    void banco.conexao.get("atual").then((c) => { if (c && !saiu) desligar = ligar(c); });
    return () => { saiu = true; desligar?.(); };
  }, [chave]);
  return null;
}

/** Diz a verdade sobre o envio: a família precisa saber se está vendo o quadro completo. */
export function SituacaoSync() {
  const estado = useEstadoSync();
  const n = usePendentes();
  if (estado === "parado") return null;
  const espera = n ? `${n} ${n === 1 ? "alteração aguarda" : "alterações aguardam"} envio.` : "";
  const [I, texto] = {
    enviando: [RefreshCw, "Enviando..."], em_dia: [Check, "Família conectada, tudo em dia"],
    sem_internet: [CloudOff, `Sem internet. Pode continuar usando. ${espera}`], falhou: [TriangleAlert, `Não foi possível sincronizar. Vamos tentar de novo. ${espera}`],
    sem_sessao: [TriangleAlert, `Sua sessão acabou. ${espera}`], desconectado: [TriangleAlert, "Você não tem mais acesso a esta família."],
  }[estado] as [typeof Check, string];
  return (
    <p role="status" className="mb-6 flex items-start gap-2 text-base text-suave print:hidden"><I aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>{texto} {estado === "sem_sessao" && <Link href="/entrar" className="underline underline-offset-4">Entrar de novo</Link>}</span></p>
  );
}
