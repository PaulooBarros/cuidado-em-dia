import { describe, expect, it } from "vitest";
import { dosesDaJanela, dosesDoDia, idDaDose, mudarHorarios, proximaDose, resumoPorDia } from "../src/lib/doses";
import { fraseDoRemedio, quantidade } from "../src/lib/textos";
import { periodoDe } from "../src/lib/tempo";
import type { Marcacao, Remedio } from "../src/lib/tipos";

const DIA = "2026-03-10";
const remedio = (extra: Partial<Remedio> = {}): Remedio => ({
  id: "r1", nome: "Teste", dose: "10 mg", quantidade: 1, unidade: "comprimido", cor: "branco",
  vigencias: [{ desde: "2026-03-01T00:00", horarios: ["08:00", "20:00"] }], ...extra,
});
const marca = (previstaPara: string): Marcacao => ({
  id: idDaDose("r1", previstaPara), remedioId: "r1", previstaPara, marcadaEm: previstaPara, por: "pessoa",
});
const situacoes = (agora: string, m: Marcacao[] = []) => dosesDoDia([remedio()], m, DIA, agora).map((d) => d.situacao);

describe("situação da dose", () => {
  it("abre 60 minutos antes e fecha 120 depois, incluindo os limites", () => {
    expect(situacoes(`${DIA}T06:59`)[0]).toBe("depois");
    expect(situacoes(`${DIA}T07:00`)[0]).toBe("agora");
    expect(situacoes(`${DIA}T10:00`)[0]).toBe("agora");
    expect(situacoes(`${DIA}T10:01`)[0]).toBe("nao_marcada");
  });
  it("dose marcada continua marcada depois do prazo", () => {
    expect(situacoes(`${DIA}T15:00`, [marca(`${DIA}T08:00`)])).toEqual(["marcada", "depois"]);
  });
  it("não cobra doses anteriores ao cadastro", () => {
    const r = remedio({ vigencias: [{ desde: `${DIA}T15:00`, horarios: ["08:00", "20:00"] }] });
    expect(dosesDoDia([r], [], DIA, `${DIA}T16:00`).map((d) => d.previstaPara)).toEqual([`${DIA}T20:00`]);
  });
  it("remédio encerrado sai da agenda e mantém o histórico", () => {
    const r = remedio({ encerradoEm: `${DIA}T12:00` });
    expect(dosesDoDia([r], [], DIA, `${DIA}T13:00`)).toHaveLength(1);
    expect(dosesDoDia([r], [], "2026-03-11", `${DIA}T13:00`)).toHaveLength(0);
  });
});

describe("janela da pessoa", () => {
  it("nunca oferece uma dose fora do prazo", () => {
    expect(dosesDaJanela([remedio()], [], `${DIA}T11:00`)).toHaveLength(0);
  });
  it("mantém a dose das 23:30 depois da meia-noite", () => {
    const r = remedio({ vigencias: [{ desde: "2026-03-01T00:00", horarios: ["23:30"] }] });
    expect(dosesDaJanela([r], [], "2026-03-11T00:45").map((d) => d.previstaPara)).toEqual([`${DIA}T23:30`]);
  });
  it("antecipa a dose das 00:15 na noite anterior", () => {
    const r = remedio({ vigencias: [{ desde: "2026-03-01T00:00", horarios: ["00:15"] }] });
    expect(dosesDaJanela([r], [], `${DIA}T23:30`).map((d) => d.previstaPara)).toEqual(["2026-03-11T00:15"]);
  });
  it("encontra a próxima dose no dia seguinte", () => {
    expect(proximaDose([remedio()], [], `${DIA}T23:00`)?.previstaPara).toBe("2026-03-11T08:00");
  });
});

describe("histórico", () => {
  it("mudar o horário não altera os dias anteriores", () => {
    const r = remedio();
    r.vigencias = mudarHorarios(r.vigencias, ["09:00"], `${DIA}T12:00`);
    expect(dosesDoDia([r], [], "2026-03-09", `${DIA}T12:00`)).toHaveLength(2);
    expect(dosesDoDia([r], [], "2026-03-11", `${DIA}T12:00`).map((d) => d.previstaPara)).toEqual(["2026-03-11T09:00"]);
  });
  it("salvar sem mudar o horário não cria nova vigência", () => {
    const v = remedio().vigencias;
    expect(mudarHorarios(v, ["20:00", "08:00"], `${DIA}T12:00`)).toBe(v);
  });
  it("o resumo não conta como falta a dose que ainda está no prazo", () => {
    expect(resumoPorDia(remedio(), [], [DIA], `${DIA}T19:30`)).toEqual([{ dia: DIA, marcadas: 0, previstas: 1 }]);
  });
});

describe("textos falados", () => {
  it("concorda em gênero e número", () => {
    expect(fraseDoRemedio({ quantidade: 1, unidade: "capsula", cor: "branco" }, "noite")).toContain("uma cápsula, cor branca");
    expect(fraseDoRemedio({ quantidade: 2, unidade: "comprimido", cor: "rosa" }, "manha")).toContain("dois comprimidos, cor rosa");
    expect(fraseDoRemedio({ quantidade: 0.5, unidade: "comprimido", cor: "azul" }, "tarde")).toContain("meio comprimido");
    expect(quantidade({ quantidade: 0.5, unidade: "comprimido" })).toBe("0,5 comprimido");
  });
  it("madrugada conta como noite", () => {
    expect(["04:59", "05:00", "12:00", "18:00"].map(periodoDe)).toEqual(["noite", "manha", "tarde", "noite"]);
  });
});
