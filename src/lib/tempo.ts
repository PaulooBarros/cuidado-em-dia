import type { Momento, Periodo } from "./tipos";

const dois = (n: number) => String(n).padStart(2, "0");

export function paraMomento(d: Date): Momento {
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${dois(d.getHours())}:${dois(d.getMinutes())}`;
}
export const agoraLocal = () => paraMomento(new Date());
export const diaDe = (m: Momento) => m.slice(0, 10);
export const horaDe = (m: Momento) => m.slice(11, 16);

export function somarMinutos(m: Momento, minutos: number): Momento {
  const d = new Date(m);
  d.setMinutes(d.getMinutes() + minutos);
  return paraMomento(d);
}
export function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T12:00`);
  d.setDate(d.getDate() + n);
  return diaDe(paraMomento(d));
}
export const ultimosDias = (dia: string, n: number) =>
  Array.from({ length: n }, (_, i) => somarDias(dia, i - n + 1));

export function periodoDe(hora: string): Periodo {
  const h = Number(hora.slice(0, 2));
  if (h >= 5 && h < 12) return "manha";
  if (h >= 12 && h < 18) return "tarde";
  return "noite";
}
export const dataCurta = (dia: string) =>
  new Date(`${dia}T12:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
export const dataLonga = (dia: string) =>
  new Date(`${dia}T12:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
