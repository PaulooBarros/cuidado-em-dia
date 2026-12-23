"use client";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { TelaPessoa } from "@/components/tela-pessoa";
import { estiloBotao } from "@/components/estilo";
import { Carregando } from "@/components/ui";
import { desmarcarDose, marcarDose, registrarEvento } from "@/lib/banco";
import { useAgora, useDados, useEstadoSync } from "@/lib/ganchos";
import { calar } from "@/lib/voz";

export default function PaginaPessoa() {
  const dados = useDados();
  const agora = useAgora();
  const estado = useEstadoSync();
  useEffect(() => calar, []);
  if (dados && !dados.pessoa && estado === "desconectado") return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-5 p-5"><h1 className="text-3xl">Este celular foi desconectado</h1><p className="text-suave">Peça para alguém da família conectar de novo.</p></main>
  );
  if (dados?.conexao && !dados.pessoa && estado !== "sem_sessao") return <main className="mx-auto max-w-md p-5"><Carregando /></main>;
  if (!dados || !agora) return <main className="mx-auto max-w-md p-5"><Carregando /></main>;
  if (!dados.pessoa) return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center justify-items-start gap-5 p-5">
      <h1 className="text-3xl">Falta cadastrar a pessoa e os remédios</h1>
      <p className="text-suave">Peça para alguém da família fazer isso primeiro.</p>
      <Link href="/comecar" className={estiloBotao()}>Fazer o cadastro</Link>
    </main>
  );
  return (
    <main className="flex min-h-dvh flex-col">
      {dados.conexao?.modo !== "aparelho" && <Link href="/painel" className="flex min-h-12 items-center gap-2 bg-tinta px-5 text-base text-white [--anel:var(--color-manha)]"><ArrowLeft aria-hidden className="size-5" />Voltar ao painel da família</Link>}
      <div className="grid flex-1"><TelaPessoa {...dados} pessoa={dados.pessoa} agora={agora}
        aoMarcar={(d) => void marcarDose(d.remedio.id, d.previstaPara, "pessoa")} aoDesmarcar={(id) => void desmarcarDose(id)}
        aoSentir={(texto) => void registrarEvento({ tipo: "sentimento", texto, por: "pessoa" })} /></div>
    </main>
  );
}
