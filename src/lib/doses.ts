import { diaDe, somarDias, somarMinutos } from "./tempo";
import type { Dose, Marcacao, Momento, Remedio, Situacao, Vigencia } from "./tipos";

/**
 * Janela em que a tela da pessoa oferece a dose. Depois dela, o app para de oferecer
 * e deixa a decisão com a família: ele não sabe se é seguro tomar atrasado.
 * Os valores são uma hipótese de produto e precisam ser validados com um profissional de saúde.
 */
export const ABRE_ANTES_MIN = 60;
export const FECHA_DEPOIS_MIN = 120;

export const idDaDose = (remedioId: string, previstaPara: Momento) => `${remedioId}|${previstaPara}`;

function situacaoDe(previstaPara: Momento, agora: Momento, marcada: boolean): Situacao {
  if (marcada) return "marcada";
  if (agora < somarMinutos(previstaPara, -ABRE_ANTES_MIN)) return "depois";
  if (agora <= somarMinutos(previstaPara, FECHA_DEPOIS_MIN)) return "agora";
  return "nao_marcada";
}

function horariosPrevistos(remedio: Remedio, dia: string): Momento[] {
  return remedio.vigencias.flatMap((v, i) => {
    const fim = remedio.vigencias[i + 1]?.desde ?? remedio.encerradoEm;
    return v.horarios
      .map((h) => `${dia}T${h}`)
      .filter((m) => m >= v.desde && (!fim || m < fim));
  });
}

/** Doses previstas no dia, mais as que foram marcadas mesmo que o horário tenha mudado depois. */
export function dosesDoDia(remedios: Remedio[], marcacoes: Marcacao[], dia: string, agora: Momento): Dose[] {
  const porId = new Map(marcacoes.map((m) => [m.id, m]));
  return remedios
    .flatMap((remedio) => {
      const marcadas = marcacoes
        .filter((m) => m.remedioId === remedio.id && diaDe(m.previstaPara) === dia)
        .map((m) => m.previstaPara);
      return [...new Set([...horariosPrevistos(remedio, dia), ...marcadas])].map((previstaPara) => {
        const id = idDaDose(remedio.id, previstaPara);
        const marcacao = porId.get(id);
        return { id, remedio, previstaPara, marcacao, situacao: situacaoDe(previstaPara, agora, !!marcacao) };
      });
    })
    .sort((a, b) => a.previstaPara.localeCompare(b.previstaPara) || a.remedio.nome.localeCompare(b.remedio.nome));
}

/** O que a pessoa vê agora. Olha também ontem e amanhã, porque a janela pode cruzar a meia-noite. */
export function dosesDaJanela(remedios: Remedio[], marcacoes: Marcacao[], agora: Momento): Dose[] {
  const hoje = diaDe(agora);
  return [somarDias(hoje, -1), hoje, somarDias(hoje, 1)]
    .flatMap((dia) => dosesDoDia(remedios, marcacoes, dia, agora))
    .filter(
      (d) =>
        agora >= somarMinutos(d.previstaPara, -ABRE_ANTES_MIN) &&
        agora <= somarMinutos(d.previstaPara, FECHA_DEPOIS_MIN),
    );
}

export function proximaDose(remedios: Remedio[], marcacoes: Marcacao[], agora: Momento): Dose | undefined {
  const hoje = diaDe(agora);
  return [hoje, somarDias(hoje, 1)]
    .flatMap((dia) => dosesDoDia(remedios, marcacoes, dia, agora))
    .find((d) => d.situacao === "depois");
}

export type ResumoDia = { dia: string; marcadas: number; previstas: number };

/** Só conta doses cujo prazo já passou ou que foram marcadas. A dose de mais tarde não é falta. */
export function resumoPorDia(remedio: Remedio, marcacoes: Marcacao[], dias: string[], agora: Momento): ResumoDia[] {
  return dias.map((dia) => {
    const doses = dosesDoDia([remedio], marcacoes, dia, agora).filter(
      (d) => d.situacao === "marcada" || d.situacao === "nao_marcada",
    );
    return { dia, previstas: doses.length, marcadas: doses.filter((d) => d.situacao === "marcada").length };
  });
}

/** Troca os horários a partir de agora, preservando o que valia antes. */
export function mudarHorarios(vigencias: Vigencia[], horarios: string[], agora: Momento): Vigencia[] {
  const novos = [...new Set(horarios)].sort();
  const atual = vigencias.at(-1);
  if (atual && atual.horarios.join() === novos.join()) return vigencias;
  return [...vigencias.filter((v) => v.desde < agora), { desde: agora, horarios: novos }];
}
export const horariosAtuais = (r: Remedio) => r.vigencias.at(-1)?.horarios ?? [];
