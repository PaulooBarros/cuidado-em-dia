"use client";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";
import { estiloBotao, VARIANTE } from "./estilo";

export function Botao({ variante, className, type = "button", ...p }: ComponentProps<"button"> & { variante?: keyof typeof VARIANTE }) {
  return <button type={type} className={estiloBotao(variante, className)} {...p} />;
}

export const estiloCampo = "block min-h-12 w-full rounded-controle border border-campo bg-white px-3.5 py-2.5 aria-invalid:border-2 aria-invalid:border-alerta";

/** Rótulo, ajuda e erro sempre ligados ao campo para o leitor de tela. */
export function Campo({ rotulo, ajuda, erro, children }: {
  rotulo: string; ajuda?: string; erro?: string;
  children: (p: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const desc = [ajuda && `${id}-a`, erro && `${id}-e`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold">{rotulo}</label>
      {ajuda && <p id={`${id}-a`} className="mb-1.5 text-base text-suave">{ajuda}</p>}
      {children({ id, "aria-invalid": erro ? true : undefined, "aria-describedby": desc })}
      {erro && <p id={`${id}-e`} className="mt-1.5 text-base font-bold text-alerta">{erro}</p>}
    </div>
  );
}

export function Janela({ aberta, aoMudar, titulo, descricao, children }: {
  aberta: boolean; aoMudar: (v: boolean) => void; titulo: string; descricao?: string; children: ReactNode;
}) {
  return (
    <Dialog.Root open={aberta} onOpenChange={aoMudar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-tinta/60" />
        <Dialog.Content {...(descricao ? {} : { "aria-describedby": undefined })}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-painel bg-white p-5 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[34rem] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-painel sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-2xl">{titulo}</Dialog.Title>
              {descricao && <Dialog.Description className="mt-2 text-suave">{descricao}</Dialog.Description>}
            </div>
            <Dialog.Close aria-label="Fechar" className="-mr-2 -mt-2 grid size-12 shrink-0 place-items-center rounded-full hover:bg-fundo"><X aria-hidden /></Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Vazio({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 border-t border-linha py-8">
      <div><h3 className="text-xl">{titulo}</h3><p className="mt-2 max-w-prose text-suave">{children}</p></div>
      {acao}
    </div>
  );
}

export function Carregando() {
  return (
    <div role="status" className="grid gap-4 motion-safe:animate-pulse">
      <span className="sr-only">Carregando</span>
      <div className="h-10 w-2/3 rounded-controle bg-linha" />
      {[0, 1, 2].map((i) => <div key={i} className="h-20 rounded-painel bg-linha/60" />)}
    </div>
  );
}
export const Marca = () => (
  <span className="inline-flex items-center gap-2.5 text-xl font-bold tracking-[-0.03em]">
    <span aria-hidden className="flex h-7 w-7 overflow-hidden rounded-lg"><i className="flex-1 bg-manha" /><i className="flex-1 bg-tarde" /><i className="flex-1 bg-noite" /></span>
    Cuidado em dia
  </span>
);
