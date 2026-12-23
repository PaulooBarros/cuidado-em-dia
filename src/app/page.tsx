import { Check, Frown, ImageIcon, Volume2 } from "lucide-react";
import Link from "next/link";
import { BotaoExemplo, Demonstracao } from "@/components/demonstracao";
import { estiloBotao } from "@/components/estilo";
import { Marca } from "@/components/ui";

const RECURSOS = [
  [ImageIcon, "Reconhece pela imagem", "Foto da caixa ou desenho com a cor e a quantidade certas. Um remédio por vez, sem lista para decifrar."],
  [Volume2, "Ouve uma voz conhecida", "Você grava a explicação com a sua voz. Se não gravar, o aparelho lê em português."],
  [Frown, "Conta como está", "Toca em um rosto e na parte do corpo que incomoda. O registro vai para o diário da família."],
] as const;

export default function Inicio() {
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><Marca /><Link href="/entrar" className="inline-flex min-h-12 items-center font-bold underline-offset-4 hover:underline">Entrar</Link></header>
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:pt-10">
          <div>
            <h1 className="text-[2.75rem] tracking-[-0.035em] sm:text-6xl lg:text-7xl">Tomar o remédio certo, mesmo sem saber ler.</h1>
            <p className="mt-6 max-w-[34rem] text-xl text-suave">Você cadastra os remédios de quem cuida. A pessoa vê a imagem, ouve a sua voz e toca no verde quando tomou.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/comecar" className={estiloBotao()}>Cadastrar remédios</Link><BotaoExemplo /></div>
            <p className="mt-5 text-base text-suave">Comece sem conta. Crie uma só quando quiser conectar a família.</p>
          </div>
          <Demonstracao />
        </section>

        <section className="bg-white" aria-labelledby="pessoa"><div className="mx-auto max-w-6xl px-5 py-20">
          <h2 id="pessoa" className="max-w-2xl text-4xl sm:text-5xl">Uma tela que não depende de leitura</h2>
          <ul className="mt-12 grid gap-10 md:grid-cols-3">{RECURSOS.map(([I, t, d]) => <li key={t}><I aria-hidden className="size-10" strokeWidth={1.75} /><h3 className="mt-5 text-2xl">{t}</h3><p className="mt-3 text-suave">{d}</p></li>)}</ul>
        </div></section>

        <section className="periodo-noite" aria-labelledby="familia"><div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2 lg:items-center">
          <div><h2 id="familia" className="text-4xl sm:text-5xl">“Não marcada” não é “não tomou”</h2>
            <p className="mt-6 max-w-[34rem] text-xl">Confundir as duas coisas pode levar a uma dose repetida. Por isso o painel separa o que sabe do que não sabe, e lembra você de perguntar antes.</p></div>
          <ul className="rounded-painel bg-white px-6 text-tinta">
            <li className="flex items-center justify-between gap-4 border-b border-linha py-5"><p><strong>Losartana</strong> 50 mg<br /><span className="text-base text-suave">08:00</span></p><strong className="flex items-center gap-1 text-certo"><Check aria-hidden className="size-5" /><span className="max-sm:sr-only">Marcada às</span> 08:06</strong></li>
            <li className="flex items-center justify-between gap-4 border-b border-linha py-5"><p><strong>Metformina</strong> 850 mg<br /><span className="text-base text-suave">12:00</span></p><strong className="shrink-0 text-alerta">Não marcada</strong></li>
            <li className="flex items-center justify-between gap-4 py-5"><p><strong>Sinvastatina</strong> 20 mg<br /><span className="text-base text-suave">20:00</span></p><span className="text-suave">Mais tarde</span></li>
          </ul>
        </div></section>

        <section className="periodo-manha" aria-labelledby="consulta"><div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2 lg:items-center">
          <div><h2 id="consulta" className=" text-4xl sm:text-5xl">Na consulta, ninguém precisa lembrar de tudo</h2>
          <p className="mt-6 max-w-[38rem] text-xl">Doses marcadas, sintomas, pressão, glicemia e as perguntas da família saem em um resumo para mostrar ou imprimir.</p>
          <Link href="/comecar" className={estiloBotao("principal", "mt-8")}>Cadastrar remédios</Link></div>
          <div className="rounded-painel bg-white p-6 sm:p-8">
            <div className="flex items-baseline justify-between gap-4"><p><strong>Metformina</strong> 850 mg</p><p><strong className="text-2xl">13</strong> de 14</p></div>
            <div aria-hidden className="mt-3 flex gap-1">{["2/2", "2/2", "1/2", "2/2", "2/2", "2/2", "2/2"].map((v, i) => <span key={i} className={v === "2/2" ? "grid h-9 flex-1 place-items-center rounded-md bg-certo text-sm font-bold text-white" : "grid h-9 flex-1 place-items-center rounded-md border-2 border-dashed border-alerta text-sm font-bold text-alerta"}>{v}</span>)}</div>
            <dl className="mt-6 grid gap-4 border-t border-linha pt-5"><div><dt className="font-bold">Pressão</dt><dd>14 por 9</dd></div><div><dt className="font-bold">Pergunta da família</dt><dd>A tontura ao levantar pode ter relação com o remédio da pressão?</dd></div></dl>
          </div>
        </div></section>
      </main>
      <footer className="mx-auto grid max-w-6xl gap-2 px-5 py-10 text-base text-suave"><p>Cuidado em dia organiza registros. Não emite alarmes, não faz diagnóstico e não substitui orientação de saúde.</p><p>Em emergência, ligue 192.</p></footer>
    </>
  );
}
