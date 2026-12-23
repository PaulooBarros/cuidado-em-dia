"use client";
import clsx from "clsx";
import { Moon, Sun, Sunrise } from "lucide-react";
import { useUrlDoBlob } from "@/lib/ganchos";
import { COR_HEX, PERIODO } from "@/lib/textos";
import type { Periodo, Remedio } from "@/lib/tipos";

const ICONE = { manha: Sunrise, tarde: Sun, noite: Moon };
export const FUNDO: Record<Periodo, string> = { manha: "periodo-manha", tarde: "periodo-tarde", noite: "periodo-noite" };

export function IconePeriodo({ periodo, className }: { periodo: Periodo; className?: string }) {
  const I = ICONE[periodo];
  return <I className={className} aria-hidden />;
}
export function SeloPeriodo({ periodo }: { periodo: Periodo }) {
  return (
    <span className={clsx("grid size-11 shrink-0 place-items-center rounded-controle", FUNDO[periodo])}>
      <IconePeriodo periodo={periodo} className="size-6" /><span className="sr-only">{PERIODO[periodo]}</span>
    </span>
  );
}

type Visual = Pick<Remedio, "unidade" | "cor" | "foto" | "quantidade">;
function Desenho({ unidade, cor, className }: Pick<Visual, "unidade" | "cor"> & { className?: string }) {
  const p = { stroke: "var(--color-tinta)", strokeWidth: 2, strokeLinejoin: "round" as const };
  const c = COR_HEX[cor];
  return (
    <svg viewBox="0 0 60 60" className={className} aria-hidden>
      {unidade === "capsula" && <g transform="rotate(-35 30 30)"><rect x="4" y="18" width="52" height="24" rx="12" fill="#fff" {...p} /><path d="M30 18H16a12 12 0 0 0 0 24h14z" fill={c} {...p} /></g>}
      {unidade === "comprimido" && <><ellipse cx="30" cy="34" rx="24" ry="17" fill="var(--color-tinta)" /><ellipse cx="30" cy="29" rx="24" ry="17" fill={c} {...p} /><path d="M14 35 46 23" {...p} /></>}
      {unidade === "gota" && <path d="M30 6c9 14 16 21 16 31a16 16 0 0 1-32 0C14 27 21 20 30 6z" fill={c} {...p} />}
      {unidade === "ml" && <><path d="M14 14h32l-4 40H18z" fill="#fff" {...p} /><path d="M16 32h28l-2 22H18z" fill={c} {...p} /></>}
    </svg>
  );
}
export function ImagemRemedio({ remedio, className }: { remedio: Visual; className?: string }) {
  const foto = useUrlDoBlob(remedio.foto);
  // eslint-disable-next-line @next/next/no-img-element -- a foto é um blob local, não passa pelo otimizador
  if (foto) return <img src={foto} alt="" className={clsx("rounded-controle object-cover", className)} />;
  return <Desenho unidade={remedio.unidade} cor={remedio.cor} className={className} />;
}
/** Repete o desenho até 4 vezes: a quantidade precisa ser entendida sem ler o número. */
export function QuantidadeVisual({ remedio }: { remedio: Visual }) {
  const conta = remedio.unidade === "comprimido" || remedio.unidade === "capsula";
  const n = conta && !remedio.foto ? Math.min(4, Math.max(1, Math.floor(remedio.quantidade))) : 1;
  return (
    <div className={clsx("flex flex-wrap items-center justify-center gap-3", remedio.quantidade === 0.5 && conta && !remedio.foto && "[clip-path:inset(0_50%_0_0)]")}>
      {Array.from({ length: n }, (_, i) => <ImagemRemedio key={i} remedio={remedio} className={n > 2 ? "size-20" : n > 1 ? "size-28" : "size-40"} />)}
    </div>
  );
}
