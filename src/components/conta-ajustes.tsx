"use client";
import { useState, type FormEvent } from "react";
import { apagarTudo, banco } from "@/lib/banco";
import { conta, mensagemConta } from "@/lib/conta";
import { sincronizar } from "@/lib/sincronia";
import { desinscreverAparelho } from "./ativar-avisos";
import { Botao, Campo, estiloCampo, Janela } from "./ui";

export function ContaAjustes() {
  const { data } = conta.useSession();
  const [pendentes, setPendentes] = useState(0);
  const [excluir, setExcluir] = useState(false);
  const [erro, setErro] = useState("");
  const [erroSair, setErroSair] = useState("");
  /** Um cadastro que nunca foi conectado não está em outro lugar, então fica no aparelho. */
  const limpar = async () => { if (await banco.conexao.get("atual")) await apagarTudo(); };
  // Navegação completa: o painel, ao ficar sem dados, levaria ao cadastro.
  async function limparESair() {
    await desinscreverAparelho().catch(() => {});
    const { error } = await conta.signOut().catch(() => ({ error: {} }));
    if (error) return setErroSair("Sem conexão. Para sair com segurança, tente de novo quando a internet voltar.");
    await limpar();
    location.replace("/");
  }
  async function sair() {
    await sincronizar();
    const n = await banco.fila.count();
    if (n) setPendentes(n); else await limparESair();
  }
  async function confirmarExclusao(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErro("");
    const { error } = await conta.deleteUser({ password: String(new FormData(e.currentTarget).get("senha") ?? "") }).catch(() => ({ error: {} }));
    if (error) return setErro(mensagemConta(error));
    await limpar(); location.replace("/");
  }
  return (
    <section className="mt-12 border-t border-linha pt-8"><h2 className="text-2xl">Sua conta</h2>
      {data && <p className="mt-2 text-suave">{data.user.name}, {data.user.email}</p>}
      <p className="mb-5 mt-2 max-w-prose text-suave">Ao sair, os dados da família saem deste aparelho e continuam no servidor.</p>
      <div className="flex flex-wrap gap-2"><Botao variante="secundario" onClick={() => void sair()}>Sair da conta</Botao><Botao variante="discreto" onClick={() => setExcluir(true)}>Excluir minha conta</Botao></div>
      {erroSair && <p role="alert" className="mt-3 font-bold text-alerta">{erroSair}</p>}
      <Janela aberta={pendentes > 0} aoMudar={() => setPendentes(0)} titulo="Ainda há registros não enviados" descricao={`${pendentes === 1 ? "1 alteração ainda não chegou" : `${pendentes} alterações ainda não chegaram`} à família. Se você sair agora, elas se perdem.`}>
        <div className="flex flex-wrap justify-end gap-2"><Botao onClick={() => setPendentes(0)}>Esperar</Botao><Botao variante="perigo" onClick={() => void limparESair()}>Sair e perder</Botao></div></Janela>
      <Janela aberta={excluir} aoMudar={setExcluir} titulo="Excluir sua conta?" descricao="Se você é a única pessoa da família, todos os remédios, registros, fotos e gravações são apagados do servidor. Não dá para desfazer.">
        <form onSubmit={confirmarExclusao} className="grid gap-5"><Campo rotulo="Confirme sua senha" erro={erro}>{(p) => <input {...p} name="senha" type="password" autoComplete="current-password" className={estiloCampo} />}</Campo>
          <div className="flex flex-wrap justify-end gap-2"><Botao variante="secundario" onClick={() => setExcluir(false)}>Cancelar</Botao><Botao type="submit" variante="perigo">Excluir conta</Botao></div></form></Janela>
    </section>
  );
}
