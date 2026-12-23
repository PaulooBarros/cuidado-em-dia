import clsx from "clsx";

export const VARIANTE = {
  principal: "bg-tinta text-white hover:bg-tinta-clara",
  secundario: "bg-white text-tinta ring-1 ring-inset ring-campo hover:bg-fundo",
  perigo: "bg-urgente text-white hover:bg-[#8f1016]",
  discreto: "text-tinta underline decoration-campo underline-offset-4 hover:decoration-tinta",
};
export const estiloBotao = (v: keyof typeof VARIANTE = "principal", extra?: string) =>
  clsx("inline-flex min-h-12 items-center justify-center gap-2 rounded-controle px-5 font-bold transition-colors duration-150 disabled:opacity-50", v === "discreto" && "!px-2 font-normal", VARIANTE[v], extra);
