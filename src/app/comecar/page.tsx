"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormPessoa } from "@/components/form-pessoa";
import { estiloBotao } from "@/components/estilo";
import { Carregando, Marca } from "@/components/ui";
import { useDados, useEstadoSync } from "@/lib/ganchos";

export default function Comecar() {
  const rota = useRouter();
  const dados = useDados();
  const saiu = useEstadoSync() === "desconectado";
  return (
    <main className="mx-auto max-w-xl px-5 py-6">
      <Link href="/" className="inline-flex min-h-12 items-center"><Marca /></Link>
      <div className="mt-10">
        {!dados ? <Carregando /> : dados.pessoa ? (
          <div className="grid justify-items-start gap-5"><h1 className="text-4xl">Já existe um cadastro neste aparelho</h1>
            <p className="text-suave">{dados.pessoa.exemplo ? "São os dados de exemplo. Para começar do zero, apague-os em Ajustes." : `Você cuida de ${dados.pessoa.nome}.`}</p>
            <Link href={dados.pessoa.exemplo ? "/painel/ajustes" : "/painel"} className={estiloBotao()}>{dados.pessoa.exemplo ? "Abrir ajustes" : "Abrir painel"}</Link></div>
        ) : (
          <>{saiu && <p role="status" className="mb-6 rounded-controle bg-alerta-fundo p-4">Este aparelho não está mais na família, e os dados dela foram apagados daqui.</p>}<h1 className="text-4xl">De quem você cuida?</h1><p className="mb-8 mt-3 text-suave">Depois você cadastra os remédios. Tudo fica neste aparelho até você decidir conectar a família. Já tem conta? <Link href="/entrar" className="inline-block py-1 underline underline-offset-4">Entrar</Link></p>
            <FormPessoa acao="Continuar para os remédios" aoSalvar={() => rota.push("/painel/remedios")} /></>
        )}
      </div>
    </main>
  );
}
