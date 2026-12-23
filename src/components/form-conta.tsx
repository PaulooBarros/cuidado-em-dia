"use client";
import { useState, type FormEvent } from "react";
import { conta, mensagemConta } from "@/lib/conta";
import { Botao, Campo, estiloCampo } from "./ui";

export function FormConta({ aoEntrar, inicio = "entrar" }: { aoEntrar: () => void; inicio?: "entrar" | "criar" }) {
  const [modo, setModo] = useState(inicio);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const criar = modo === "criar";
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? "").trim();
    const email = v("email"), password = String(f.get("senha") ?? "");
    if (criar && !v("nome")) return setErro("Escreva seu nome.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErro("Confira o e-mail.");
    if (criar && password.length < 10) return setErro("A senha precisa ter pelo menos 10 caracteres.");
    if (!password) return setErro("Escreva sua senha.");
    setErro(""); setEnviando(true);
    try {
      const { error } = criar ? await conta.signUp.email({ name: v("nome"), email, password }) : await conta.signIn.email({ email, password });
      if (error) setErro(mensagemConta(error)); else aoEntrar();
    } catch { setErro("Sem conexão. Verifique a internet e tente de novo."); }
    setEnviando(false);
  }
  return (
    <form onSubmit={enviar} noValidate className="grid gap-6">
      {criar && <Campo rotulo="Seu nome" ajuda="A família vê este nome ao lado do que você marca.">{(p) => <input {...p} name="nome" maxLength={60} autoComplete="name" className={estiloCampo} />}</Campo>}
      <Campo rotulo="E-mail">{(p) => <input {...p} name="email" type="email" autoComplete="email" className={estiloCampo} />}</Campo>
      <Campo rotulo="Senha" ajuda={criar ? "Pelo menos 10 caracteres. Uma frase curta funciona bem." : undefined}>{(p) => <input {...p} name="senha" type="password" autoComplete={criar ? "new-password" : "current-password"} className={estiloCampo} />}</Campo>
      {erro && <p role="alert" className="font-bold text-alerta">{erro}</p>}
      <div className="flex flex-wrap items-center gap-3"><Botao type="submit" disabled={enviando}>{enviando ? "Aguarde..." : criar ? "Criar conta" : "Entrar"}</Botao>
        <Botao variante="discreto" onClick={() => { setModo(criar ? "entrar" : "criar"); setErro(""); }}>{criar ? "Já tenho conta" : "Criar uma conta"}</Botao></div>
    </form>
  );
}
