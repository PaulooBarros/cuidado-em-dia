import { describe, expect, it } from "vitest";
import { dosesParaAvisar, enderecoDePush, momentoNoFuso, textoDoAviso } from "../src/lib/avisos";
import { idDaDose } from "../src/lib/doses";
import type { Marcacao, Remedio } from "../src/lib/tipos";

const DIA = "2026-03-10";
const remedio = (horarios: string[], extra: Partial<Remedio> = {}): Remedio => ({
  id: "r1", nome: "Losartana", dose: "50 mg", quantidade: 1, unidade: "comprimido", cor: "branco",
  vigencias: [{ desde: "2026-03-01T00:00", horarios }], ...extra,
});
const marca = (previstaPara: string): Marcacao => ({
  id: idDaDose("r1", previstaPara), remedioId: "r1", previstaPara, marcadaEm: previstaPara, por: "pessoa",
});
const previstas = (agora: string, r = remedio(["08:00", "20:00"]), m: Marcacao[] = []) =>
  dosesParaAvisar([r], m, agora).map((d) => d.previstaPara);

describe("doses para avisar", () => {
  it("avisa do fim da janela até 60 minutos depois, incluindo os limites", () => {
    expect(previstas(`${DIA}T10:00`)).toEqual([]);
    expect(previstas(`${DIA}T10:01`)).toEqual([`${DIA}T08:00`]);
    expect(previstas(`${DIA}T11:00`)).toEqual([`${DIA}T08:00`]);
    expect(previstas(`${DIA}T11:01`)).toEqual([]);
  });
  it("não avisa dose marcada", () => {
    expect(previstas(`${DIA}T10:30`, undefined, [marca(`${DIA}T08:00`)])).toEqual([]);
  });
  it("encontra a dose de ontem quando a janela cruza a meia-noite", () => {
    expect(previstas("2026-03-11T01:31", remedio(["23:30"]))).toEqual([`${DIA}T23:30`]);
    expect(previstas("2026-03-11T00:10", remedio(["22:00"]))).toEqual([`${DIA}T22:00`]);
  });
  it("não avisa dose anterior ao cadastro nem de remédio encerrado", () => {
    expect(previstas(`${DIA}T10:30`, remedio(["08:00"], { vigencias: [{ desde: `${DIA}T09:00`, horarios: ["08:00"] }] }))).toEqual([]);
    expect(previstas(`${DIA}T10:30`, remedio(["08:00"], { encerradoEm: `${DIA}T07:00` }))).toEqual([]);
  });
});

describe("texto do aviso", () => {
  it("diz que não foi marcada e pede para perguntar", () => {
    expect(textoDoAviso([`${DIA}T08:00`])).toEqual({
      titulo: "Uma dose não foi marcada", corpo: "Horário: 08:00. Pergunte antes de dar outra dose.",
    });
  });
  it("junta várias doses em um aviso, sem repetir horário", () => {
    expect(textoDoAviso([`${DIA}T08:30`, `${DIA}T08:00`, `${DIA}T08:00`])).toEqual({
      titulo: "3 doses não foram marcadas", corpo: "Horários: 08:00 e 08:30. Pergunte antes de dar outra dose.",
    });
    expect(textoDoAviso([`${DIA}T08:00`, `${DIA}T08:00`]).corpo).toBe("Horário: 08:00. Pergunte antes de dar outra dose.");
  });
});

describe("hora local da família", () => {
  it("usa o fuso, inclusive na virada do dia", () => {
    const d = new Date("2026-03-11T02:05:00Z");
    expect(momentoNoFuso(d, "America/Sao_Paulo")).toBe(`${DIA}T23:05`);
    expect(momentoNoFuso(d, "America/Manaus")).toBe(`${DIA}T22:05`);
    expect(momentoNoFuso(new Date("2026-03-11T03:00:00Z"), "America/Sao_Paulo")).toBe("2026-03-11T00:00");
  });
});

describe("endereço de push", () => {
  it("aceita só os serviços conhecidos, por https", () => {
    for (const ok of ["https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-bn3p.notify.windows.com/w/?token=x", "https://web.push.apple.com/x"])
      expect(enderecoDePush(ok), ok).toBe(true);
    for (const nao of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://169.254.169.254/", "https://fcm.googleapis.com.exemplo.com/x", "https://exemplopush.apple.com/x", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "https://exemplo.com/fcm.googleapis.com", "x"])
      expect(enderecoDePush(nao), nao).toBe(false);
  });
});
