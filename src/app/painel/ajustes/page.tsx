"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { usePainel } from "@/components/dados-painel";
import { FormPessoa } from "@/components/form-pessoa";
import { ContaAjustes } from "@/components/conta-ajustes";
import { Botao, Janela } from "@/components/ui";
import { apagarTudo } from "@/lib/banco";

export default function Ajustes() {
  const { pessoa, conexao, podeEditar } = usePainel();
  const rota = useRouter();
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <h1 className="mb-8 text-[2.25rem] sm:text-5xl">Ajustes</h1>
      {podeEditar && <FormPessoa pessoa={pessoa} acao="Salvar alterações" aoSalvar={() => toast.success("Alterações salvas")} />}
      {conexao ? <ContaAjustes /> : <><section className="mt-12 border-t border-linha pt-8"><h2 className="text-2xl">Seus dados</h2>
        <p className="mb-5 mt-2 max-w-prose text-suave">Tudo fica guardado só neste navegador. Se você limpar os dados dele ou trocar de aparelho, os registros se perdem.</p>
        <Botao variante="secundario" onClick={() => setAberta(true)}>{pessoa.exemplo ? "Apagar o exemplo e começar do zero" : "Apagar todos os dados"}</Botao></section>
      <Janela aberta={aberta} aoMudar={setAberta} titulo="Apagar tudo deste aparelho?" descricao="Remédios, registros, fotos e gravações serão apagados. Não dá para desfazer.">
        <div className="flex flex-wrap justify-end gap-2"><Botao variante="secundario" onClick={() => setAberta(false)}>Cancelar</Botao><Botao variante="perigo" onClick={async () => { await apagarTudo(); rota.replace("/comecar"); }}>Apagar tudo</Botao></div>
      </Janela></>}
    </>
  );
}
