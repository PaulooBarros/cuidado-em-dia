import { dosesDoDia, idDaDose } from "./doses";
import { diaDe, horaDe, somarDias, somarMinutos } from "./tempo";
import type { Evento, Marcacao, Momento, Pergunta, Pessoa, Remedio } from "./tipos";

/** Dados fictícios. Os horários partem da hora atual para sempre haver uma dose a tomar na demonstração. */
export function criarExemplo(agora: Momento) {
  const hoje = diaDe(agora);
  const base = `${hoje}T${horaDe(agora).slice(0, 2)}:00`;
  const hora = (h: number) => horaDe(somarMinutos(base, h * 60));
  const desde = `${somarDias(hoje, -6)}T00:00`;
  const v = (...horarios: string[]) => [{ desde, horarios: horarios.sort() }];

  const pessoa: Pessoa = { id: "principal", nome: "Lúcia", contatoNome: "Rafael", contatoTelefone: "", exemplo: true };
  const remedios: Remedio[] = [
    { id: "ex-metformina", nome: "Metformina", dose: "850 mg", quantidade: 1, unidade: "capsula", cor: "azul", vigencias: v(hora(0), hora(10)) },
    { id: "ex-sinvastatina", nome: "Sinvastatina", dose: "20 mg", quantidade: 1, unidade: "comprimido", cor: "rosa", vigencias: v(hora(0)) },
    { id: "ex-losartana", nome: "Losartana", dose: "50 mg", quantidade: 2, unidade: "comprimido", cor: "branco", vigencias: v(hora(-4)) },
  ];
  const marcacoes: Marcacao[] = [];
  for (let n = 6; n >= 0; n--) {
    const dia = somarDias(hoje, -n);
    dosesDoDia(remedios, [], dia, agora).forEach((d, i) => {
      const falhou = (n === 2 && i === 1) || (n === 4 && i === 2) || (n === 5 && i === 0);
      if (falhou || d.situacao !== "nao_marcada") return;
      marcacoes.push({ id: idDaDose(d.remedio.id, d.previstaPara), remedioId: d.remedio.id, previstaPara: d.previstaPara, marcadaEm: somarMinutos(d.previstaPara, 8), por: n === 3 ? "familia" : "pessoa" });
    });
  }
  const em = (n: number, h: string) => `${somarDias(hoje, -n)}T${h}`;
  const eventos: Evento[] = [
    { id: "ev1", em: em(1, "19:10"), tipo: "pressao", texto: "14 por 9", por: "familia" },
    { id: "ev2", em: em(2, "09:20"), tipo: "sentimento", texto: "Mal: cabeça", por: "pessoa" },
    { id: "ev3", em: em(4, "07:05"), tipo: "observacao", texto: "Ficou tonta ao levantar da cama.", por: "familia" },
    { id: "ev4", em: em(5, "08:30"), tipo: "glicemia", texto: "132 em jejum", por: "familia" },
  ];
  const perguntas: Pergunta[] = [{ id: "pe1", texto: "A tontura ao levantar pode ter relação com o remédio da pressão?", criadaEm: em(4, "07:10") }];
  return { pessoa, remedios, marcacoes, eventos, perguntas };
}
