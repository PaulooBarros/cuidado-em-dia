import { dosesDoDia, FECHA_DEPOIS_MIN } from "./doses";
import { diaDe, horaDe, somarDias, somarMinutos } from "./tempo";
import type { Dose, Marcacao, Momento, Remedio } from "./tipos";

/** Passado esse tempo, o aviso já não ajuda. Também evita uma enxurrada quando a tarefa volta de uma parada. */
export const AVISA_ATE_MIN = 60;

/** Doses sem marcação cuja janela acabou de fechar. Olha ontem também, porque a janela pode cruzar a meia-noite. */
export function dosesParaAvisar(remedios: Remedio[], marcacoes: Marcacao[], agora: Momento): Dose[] {
  const hoje = diaDe(agora);
  return [somarDias(hoje, -1), hoje]
    .flatMap((dia) => dosesDoDia(remedios, marcacoes, dia, agora))
    .filter((d) => d.situacao === "nao_marcada" && agora <= somarMinutos(d.previstaPara, FECHA_DEPOIS_MIN + AVISA_ATE_MIN));
}

/** Aparece na tela bloqueada: sem nome de remédio nem da pessoa. O app só sabe que não foi marcada. */
export function textoDoAviso(previstas: Momento[]): { titulo: string; corpo: string } {
  const horas = [...new Set([...previstas].sort().map(horaDe))];
  const lista = horas.length > 1 ? `${horas.slice(0, -1).join(", ")} e ${horas.at(-1)}` : horas[0];
  return {
    titulo: previstas.length > 1 ? `${previstas.length} doses não foram marcadas` : "Uma dose não foi marcada",
    corpo: horas.length > 1
      ? `Horários: ${lista}. Pergunte antes de dar outra dose.`
      : `Horário: ${lista}. Pergunte antes de dar outra dose.`,
  };
}

/** Hora local da família, no mesmo formato dos registros. */
export const momentoNoFuso = (d: Date, fuso: string): Momento =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: fuso, dateStyle: "short", timeStyle: "short" }).format(d).replace(" ", "T");

/** O servidor faz pedidos a este endereço. Só aceita serviços de push conhecidos, para não virar porta para a rede interna. */
export function enderecoDePush(endereco: string): boolean {
  if (!URL.canParse(endereco)) return false;
  const u = new URL(endereco);
  const conhecido = u.hostname === "fcm.googleapis.com"
    || [".push.services.mozilla.com", ".notify.windows.com", ".push.apple.com"].some((s) => u.hostname.endsWith(s));
  return u.protocol === "https:" && !u.port && !u.username && !u.password && conhecido;
}
