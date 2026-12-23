"use client";
import clsx from "clsx";
import { CalendarCheck, ClipboardList, NotebookPen, Pill, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useAgora, useDados, type Dados } from "@/lib/ganchos";
import type { Momento, Pessoa } from "@/lib/tipos";
import { SituacaoSync } from "./sincronizador";
import { Carregando, Marca } from "./ui";

type Contexto = Dados & { pessoa: Pessoa; agora: Momento; podeEditar: boolean };
const Ctx = createContext<Contexto | null>(null);
export function usePainel() {
  const c = useContext(Ctx);
  if (!c) throw new Error("usePainel precisa estar dentro do Painel");
  return c;
}
const MENU = [
  ["/painel", "Hoje", CalendarCheck], ["/painel/remedios", "Remédios", Pill],
  ["/painel/diario", "Diário", NotebookPen], ["/painel/consulta", "Consulta", ClipboardList], ["/painel/familia", "Família", Users],
] as const;

export function Painel({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const rota = useRouter();
  const dados = useDados();
  const agora = useAgora();
  const semCadastro = dados && !dados.pessoa;
  const aparelho = dados?.conexao?.modo === "aparelho";
  const baixando = !!dados?.conexao && !dados.pessoa;
  useEffect(() => {
    if (aparelho) rota.replace("/pessoa");
    else if (semCadastro && !baixando) rota.replace("/comecar");
  }, [aparelho, semCadastro, baixando, rota]);

  const item = (ativo: boolean) => clsx(
    "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-controle text-sm lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-[1.0625rem]",
    ativo ? "font-bold text-tinta lg:bg-fundo" : "text-suave hover:text-tinta");
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_minmax(0,1fr)] print:block">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-controle focus:bg-white focus:px-4 focus:py-3">Pular para o conteúdo</a>
      <aside className="flex items-center justify-between px-5 pt-4 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:justify-start lg:gap-8 lg:border-r lg:border-linha lg:bg-white lg:p-5 print:hidden">
        <Link href="/" aria-label="Cuidado em dia, página inicial" className="flex min-h-12 items-center"><Marca /></Link>
        <nav aria-label="Painel" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-linha bg-white px-2 pb-[env(safe-area-inset-bottom)] lg:static lg:flex-col lg:gap-1 lg:border-0 lg:p-0">
          {MENU.map(([href, nome, I]) => <Link key={href} href={href} aria-current={caminho === href ? "page" : undefined} className={item(caminho === href)}><I aria-hidden className="size-6" strokeWidth={caminho === href ? 2.5 : 2} />{nome}</Link>)}
        </nav>
        <Link href="/painel/ajustes" aria-current={caminho === "/painel/ajustes" ? "page" : undefined} className={clsx(item(caminho === "/painel/ajustes"), "!flex-none max-lg:size-12 lg:mt-auto")}><Settings aria-hidden className="size-6" /><span className="max-lg:sr-only">Ajustes</span></Link>
      </aside>
      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-5 pb-32 pt-7 outline-none lg:py-12 print:max-w-none print:p-0">
        {dados?.pessoa && agora && !aparelho ? (
          <Ctx value={{ ...dados, pessoa: dados.pessoa, agora, podeEditar: dados.conexao?.papel !== "leitor" }}>
            <SituacaoSync />
            {dados.pessoa.exemplo && <p className="mb-6 text-base text-suave print:mb-2">Dados fictícios de demonstração. <Link href="/painel/ajustes" className="inline-block py-1 underline underline-offset-4 print:hidden">Começar do zero</Link></p>}
            {children}
          </Ctx>
        ) : <Carregando />}
      </main>
    </div>
  );
}
