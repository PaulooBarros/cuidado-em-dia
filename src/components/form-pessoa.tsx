"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { gravar } from "@/lib/banco";
import type { Pessoa } from "@/lib/tipos";
import { Botao, Campo, estiloCampo } from "./ui";

const esquema = z.object({
  nome: z.string().trim().min(1, "Escreva o nome de quem você cuida.").max(60),
  contatoNome: z.string().trim().max(60),
  contatoTelefone: z.string().trim().refine((t) => !t || (/^[\d\s()+-]+$/.test(t) && t.replace(/\D/g, "").length >= 10), "Informe o telefone com DDD ou deixe em branco."),
});

export function FormPessoa({ pessoa, acao, aoSalvar }: { pessoa?: Pessoa; acao: string; aoSalvar: () => void }) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof esquema>>({
    resolver: zodResolver(esquema), defaultValues: pessoa ?? { nome: "", contatoNome: "", contatoTelefone: "" },
  });
  return (
    <form noValidate className="grid gap-6" onSubmit={handleSubmit(async (v) => {
      try { await gravar("pessoa", { id: "principal", exemplo: pessoa?.exemplo ?? false, ...v }); aoSalvar(); }
      catch { setError("root", { message: "Não foi possível salvar neste navegador. Saia do modo anônimo e tente de novo." }); }
    })}>
      <Campo rotulo="Nome de quem você cuida" erro={errors.nome?.message}>{(p) => <input {...p} {...register("nome")} autoComplete="off" className={estiloCampo} />}</Campo>
      <Campo rotulo="Seu nome (opcional)" erro={errors.contatoNome?.message}>{(p) => <input {...p} {...register("contatoNome")} autoComplete="given-name" className={estiloCampo} />}</Campo>
      <Campo rotulo="Seu telefone (opcional)" ajuda="Vira um botão grande quando a pessoa disser que está mal." erro={errors.contatoTelefone?.message}>{(p) => <input {...p} {...register("contatoTelefone")} type="tel" autoComplete="tel" className={estiloCampo} />}</Campo>
      {errors.root && <p role="alert" className="font-bold text-alerta">{errors.root.message}</p>}
      <Botao type="submit" disabled={isSubmitting} className="justify-self-start">{acao}</Botao>
    </form>
  );
}
