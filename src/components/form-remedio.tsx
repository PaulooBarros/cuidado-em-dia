"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import clsx from "clsx";
import { Camera, Plus, Trash2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { gravar, novoId } from "@/lib/banco";
import { horariosAtuais, mudarHorarios } from "@/lib/doses";
import { reduzirFoto } from "@/lib/foto";
import { useUrlDoBlob } from "@/lib/ganchos";
import type { CampoRascunho, Rascunho } from "@/lib/receita";
import { COR_HEX, UNIDADE_ROTULO } from "@/lib/textos";
import { agoraLocal } from "@/lib/tempo";
import { CORES, UNIDADES, type Remedio } from "@/lib/tipos";
import { Gravador } from "./gravador";
import { ImagemRemedio } from "./remedio";
import { Botao, Campo, estiloCampo } from "./ui";

const esquema = z.object({
  nome: z.string().trim().min(1, "Escreva o nome do remédio.").max(60),
  dose: z.string().trim().max(30),
  quantidade: z.number({ error: "Informe a quantidade." }).min(0.5, "A menor quantidade é 0,5.").max(100, "Confira a quantidade: o máximo é 100."),
  unidade: z.enum(UNIDADES, { error: "Escolha o tipo." }),
  cor: z.enum(CORES, { error: "Escolha a cor." }),
  horarios: z.array(z.object({ hora: z.string().regex(/^\d{2}:\d{2}$/, "Escolha a hora.") })).min(1)
    .refine((l) => new Set(l.map((x) => x.hora)).size === l.length, "Há dois horários iguais."),
}).refine((v) => v.unidade === "ml" || v.unidade === "comprimido" ? Number.isInteger(v.quantidade * 2) : Number.isInteger(v.quantidade), {
  path: ["quantidade"], message: "Use um número inteiro. Só comprimido e líquido aceitam metade.",
});
type Valores = z.infer<typeof esquema>;

export type DaReceita = { rascunho: Rascunho; textoOriginal: string; foto: Blob };

/** Com `receita`, o que não foi lido com clareza fica em branco: um valor padrão pareceria ter vindo da receita. */
export function FormRemedio({ remedio, receita, aoSalvar }: { remedio?: Remedio; receita?: DaReceita; aoSalvar: () => void }) {
  const lido = receita?.rascunho.valores;
  const urlReceita = useUrlDoBlob(receita?.foto);
  const conferir = (c: CampoRascunho) => receita?.rascunho.conferir[c] && (
    <p className="mt-2 flex items-start gap-1.5 text-base text-alerta"><TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" /><span><strong>Conferir:</strong> {receita.rascunho.conferir[c]}</span></p>
  );
  const [foto, setFoto] = useState(remedio?.foto);
  const [audio, setAudio] = useState(remedio?.audio);
  const [erroGeral, setErroGeral] = useState("");
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: remedio
      ? { ...remedio, horarios: horariosAtuais(remedio).map((hora) => ({ hora })) }
      : lido ? { nome: lido.nome, dose: lido.dose, quantidade: lido.quantidade ?? undefined, unidade: lido.unidade ?? undefined, horarios: (lido.horarios.length ? lido.horarios : [""]).map((hora) => ({ hora })) }
      : { nome: "", dose: "", quantidade: 1, unidade: "comprimido", cor: "branco", horarios: [{ hora: "08:00" }] },
  });
  const horas = useFieldArray({ control, name: "horarios" });
  const [unidade, cor] = useWatch({ control, name: ["unidade", "cor"] });

  const salvar = handleSubmit(async ({ horarios, ...v }) => {
    setErroGeral("");
    try {
      await gravar("remedios", {
        ...remedio, ...v, id: remedio?.id ?? novoId(), foto, audio,
        vigencias: mudarHorarios(remedio?.vigencias ?? [], horarios.map((h) => h.hora), agoraLocal()),
      });
      aoSalvar();
    } catch { setErroGeral("Não foi possível salvar neste aparelho. Libere espaço e tente de novo."); }
  });

  return (
    <form onSubmit={salvar} noValidate className="grid gap-6">
      {receita && <div className="grid gap-3 border-b border-linha pb-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- blob local */}
        {urlReceita && <a href={urlReceita} target="_blank" rel="noreferrer"><img src={urlReceita} alt="Foto da receita. Abrir em tamanho real" className="max-h-56 w-full rounded-controle bg-fundo object-contain" /></a>}
        <p><strong>Na receita:</strong> <span className="whitespace-pre-wrap break-words">{receita.textoOriginal || "Nada legível"}</span></p></div>}
      <div><Campo rotulo="Nome do remédio" erro={errors.nome?.message}>{(p) => <input {...p} {...register("nome")} autoComplete="off" className={estiloCampo} />}</Campo>{conferir("nome")}</div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div><Campo rotulo="Dose" ajuda="Como está na caixa. Ex.: 50 mg" erro={errors.dose?.message}>{(p) => <input {...p} {...register("dose")} autoComplete="off" className={estiloCampo} />}</Campo>{conferir("dose")}</div>
        <div><Campo rotulo="Quantidade" ajuda="Quanto tomar de cada vez" erro={errors.quantidade?.message}>{(p) => <input {...p} {...register("quantidade", { valueAsNumber: true })} type="number" inputMode="decimal" min={0.5} step={0.5} className={estiloCampo} />}</Campo>{conferir("quantidade")}</div>
      </div>
      <div><Campo rotulo="Tipo" erro={errors.unidade?.message}>{(p) => <select {...p} {...register("unidade")} className={estiloCampo}>{receita && <option value="">Escolha</option>}{UNIDADES.map((u) => <option key={u} value={u}>{UNIDADE_ROTULO[u]}</option>)}</select>}</Campo>{conferir("unidade")}</div>

      <fieldset>
        <legend className="mb-2 font-bold">Horários</legend>
        <div className="grid gap-2">{horas.fields.map((f, i) => (
          <div key={f.id} className="flex gap-2">
            <input type="time" aria-label={`Horário ${i + 1}`} aria-invalid={errors.horarios?.[i] ? true : undefined} {...register(`horarios.${i}.hora`)} className={clsx(estiloCampo, "!w-40")} />
            {horas.fields.length > 1 && <button type="button" onClick={() => horas.remove(i)} aria-label={`Remover horário ${i + 1}`} className="grid size-12 place-items-center rounded-controle hover:bg-fundo"><Trash2 aria-hidden className="size-5" /></button>}
          </div>))}</div>
        {errors.horarios && <p role="alert" className="mt-2 font-bold text-alerta">{errors.horarios.root?.message ?? errors.horarios.message ?? "Preencha todos os horários."}</p>}
        <Botao variante="discreto" className="mt-1" onClick={() => horas.append({ hora: "" })}><Plus aria-hidden className="size-5" />Adicionar horário</Botao>
        {conferir("horarios")}
      </fieldset>

      <div className="grid gap-3">
        <p className="font-bold">Como a pessoa vai reconhecer</p>
        <div className="flex items-center gap-4">
          <ImagemRemedio remedio={{ unidade: unidade || "comprimido", cor: cor ?? "branco", foto, quantidade: 1 }} className="size-24 shrink-0" />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex min-h-12 items-center gap-2 rounded-controle px-5 font-bold ring-1 ring-inset ring-campo focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-foco hover:bg-fundo">
              <Camera aria-hidden className="size-5" />{foto ? "Trocar foto" : "Usar foto"}
              <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
                const arquivo = e.target.files?.[0]; e.target.value = "";
                if (!arquivo) return;
                try { setFoto(await reduzirFoto(arquivo)); setErroGeral(""); } catch { setErroGeral("Não foi possível abrir essa foto. Tente outra imagem."); }
              }} />
            </label>
            {foto && <Botao variante="discreto" onClick={() => setFoto(undefined)}>Remover foto</Botao>}
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-base text-suave">Cor do remédio</legend>
          <div className="flex flex-wrap gap-2">{CORES.map((c) => (
            <label key={c} className="flex min-h-11 items-center gap-2 rounded-full border border-campo px-3.5 text-base has-checked:border-tinta has-checked:bg-tinta has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-foco">
              <input type="radio" value={c} {...register("cor")} className="sr-only" /><i aria-hidden className="size-5 rounded-full ring-1 ring-tinta" style={{ background: COR_HEX[c] }} />{c}
            </label>))}</div>
          {errors.cor && <p role="alert" className="mt-2 font-bold text-alerta">{errors.cor.message}</p>}
        </fieldset>
      </div>
      <Gravador valor={audio} aoMudar={setAudio} />
      {erroGeral && <p role="alert" className="font-bold text-alerta">{erroGeral}</p>}
      <Botao type="submit" disabled={isSubmitting} className="w-full">{isSubmitting ? "Salvando..." : "Salvar remédio"}</Botao>
    </form>
  );
}
