import Link from "next/link";
import type { ReactNode } from "react";
import { Marca } from "./ui";
/** Página simples, de uma tarefa só. */
export const Moldura = ({ titulo, texto, children }: { titulo: string; texto?: ReactNode; children?: ReactNode }) => (
  <main className="mx-auto max-w-xl px-5 py-6">
    <Link href="/" className="inline-flex min-h-12 items-center"><Marca /></Link>
    <h1 className="mt-10 text-4xl">{titulo}</h1>
    {texto && <p className="mt-3 text-suave">{texto}</p>}
    <div className="mt-8">{children}</div>
  </main>
);
