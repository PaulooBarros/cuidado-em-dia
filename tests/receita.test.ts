import { describe, expect, it } from "vitest";
import { leituraReceita, paraRascunho, tipoDaImagem, type ItemLido } from "../src/lib/receita";

const claro = <T>(valor: T) => ({ valor, confianca: "claro" as const });
const item = (extra: Partial<ItemLido> = {}): ItemLido => ({
  textoOriginal: "Losartana 50 mg. Tomar 1 comprimido às 8h e às 20h", legivel: true,
  nome: claro("Losartana"), dose: claro("50 mg"), quantidade: claro(1), unidade: claro("comprimido"),
  uso: "todo_dia", horarios: claro(["08:00", "20:00"]), origemHorarios: "escritos", observacoes: null, ...extra,
});
const VAZIO = { nome: "", dose: "", quantidade: null, unidade: null, horarios: [] };
const comTexto = (textoOriginal: string, extra: Partial<ItemLido> = {}) => paraRascunho(item({ textoOriginal, ...extra }));
const posologia = (texto: string, horarios: string[], extra: Partial<ItemLido> = {}) =>
  comTexto(`Losartana 50 mg. Tomar 1 comprimido ${texto}`, { horarios: claro(horarios), origemHorarios: "calculados", ...extra });

describe("rascunho da receita", () => {
  it("aceita o que está claro e escrito", () => {
    expect(paraRascunho(item())).toEqual({ valores: { nome: "Losartana", dose: "50 mg", quantidade: 1, unidade: "comprimido", horarios: ["08:00", "20:00"] }, conferir: {} });
  });
  it("esvazia e sinaliza tudo que é duvidoso, ausente ou nulo", () => {
    for (const campo of ["nome", "dose", "quantidade", "unidade", "horarios"] as const) {
      for (const confianca of ["duvidoso", "ausente"] as const) {
        const r = paraRascunho(item({ [campo]: { valor: item()[campo].valor, confianca } }));
        expect(r.valores[campo]).toEqual(VAZIO[campo]);
        expect(Object.keys(r.conferir)).toEqual([campo]);
      }
      expect(paraRascunho(item({ [campo]: claro(null) })).conferir[campo]).toBeTruthy();
    }
  });
  it("trecho ilegível não preenche nada, mesmo com campos claros", () => {
    const r = paraRascunho(item({ legivel: false }));
    expect(r.valores).toEqual(VAZIO);
    expect(Object.keys(r.conferir)).toHaveLength(5);
  });
});

describe("dose e nome literais", () => {
  it("recusa dose que não está na transcrição", () => {
    for (const dose of ["500 mg", "5 mg", "0 mg", "50 mcg", "50", "mg"]) {
      const r = paraRascunho(item({ dose: claro(dose) }));
      expect(r.valores.dose, dose).toBe("");
      expect(r.conferir.dose, dose).toBeTruthy();
    }
  });
  it("não perde a vírgula nem o denominador", () => {
    expect(comTexto("Losartana 2,5 mg 1 comprimido", { dose: claro("5 mg") }).valores.dose).toBe("");
    expect(comTexto("Losartana 25 mg/ml", { dose: claro("25 mg") }).valores.dose).toBe("");
    expect(comTexto("Losartana 25mg/ml", { dose: claro("25 mg/ml") }).valores.dose).toBe("25 mg/ml");
    expect(comTexto("Losartana 0,25mg", { dose: claro("0,25 mg") }).valores.dose).toBe("0,25 mg");
  });
  it("recusa texto longo e nome corrigido pelo modelo", () => {
    expect(paraRascunho(item({ dose: claro("50 mg ".repeat(6)) })).valores.dose).toBe("");
    expect(comTexto("Lozartan 50 mg 1 comprimido").valores.nome).toBe("");
    expect(comTexto(`${"a".repeat(61)} 50 mg`, { nome: claro("a".repeat(61)) }).valores.nome).toBe("");
  });
});

describe("quantidade e tipo", () => {
  const qtd = (texto: string, n: number, extra: Partial<ItemLido> = {}) => comTexto(texto, { quantidade: claro(n), ...extra }).valores.quantidade;
  it("recusa fora do limite ou fração que o app não aceita", () => {
    for (const n of [0, -1, 0.25, 0.75, 101, NaN, Infinity]) expect(qtd(`tomar ${n}`, n), String(n)).toBeNull();
  });
  it("só divide comprimido e líquido", () => {
    expect(qtd("tomar 1/2 comprimido", 0.5)).toBe(0.5);
    expect(qtd("tomar 2,5 ml", 2.5, { unidade: claro("ml") })).toBe(2.5);
    for (const u of ["capsula", "gota"] as const) expect(qtd("tomar 0,5", 0.5, { unidade: claro(u) })).toBeNull();
  });
  it("confere o número com o texto", () => {
    for (const [t, n] of [["um comprimido", 1], ["duas cápsulas", 2], ["01 cp", 1], ["meio comprimido", 0.5], ["½ cp", 0.5], ["1 e 1/2 cp", 1.5], ["1,5 cp", 1.5]] as const) expect(qtd(t, n), t).toBe(n);
    for (const [t, n] of [["1/2 comprimido", 1], ["1 e meio comprimido", 1], ["1 e 1/2 cp", 0.5], ["1 cp 2x ao dia", 2], ["1 cp por 7 dias", 7], ["50 mg", 50], ["10 gotas", 1], ["1,5 ml", 1]] as const) expect(qtd(t, n), t).toBeNull();
  });
  it("tipo desconhecido fica vazio", () => {
    expect(paraRascunho(item({ unidade: claro("outra") })).conferir.unidade).toBeTruthy();
    expect(paraRascunho(item({ unidade: claro("sachê" as "outra") })).valores.unidade).toBeNull();
  });
});

describe("horários", () => {
  it("intervalo vira sugestão, mesmo que o modelo diga que está escrito", () => {
    for (const texto of ["de 8 em 8 horas", "8/8h", "a cada 8 horas", "de 8h em 8h", "3x ao dia"]) for (const origemHorarios of ["calculados", "escritos"] as const) {
      const r = posologia(texto, ["22:00", "06:00", "14:00"], { origemHorarios });
      expect(r.valores.horarios, texto).toEqual(["06:00", "14:00", "22:00"]);
      expect(r.conferir.horarios, texto).toMatch(/sugeridos/);
    }
  });
  it("hora que não está no texto é sugestão", () => {
    expect(posologia("à noite", ["20:00"], { origemHorarios: "escritos" }).conferir.horarios).toMatch(/sugeridos/);
    expect(comTexto("Rosuvastatina 20 mg à noite", { horarios: claro(["20:00"]) }).conferir.horarios).toMatch(/sugeridos/);
    expect(posologia("às 8h30", ["08:00"], { origemHorarios: "escritos" }).conferir.horarios).toMatch(/sugeridos/);
    expect(posologia("às 8h30", ["08:30"], { origemHorarios: "escritos" }).conferir.horarios).toBeUndefined();
  });
  it("sugestão que não bate com a frequência é descartada", () => {
    expect(posologia("8/8h", ["08:00", "20:00"]).valores.horarios).toEqual([]);
    expect(posologia("12/12h", ["08:00", "18:00"]).valores.horarios).toEqual([]);
    expect(posologia("2x ao dia", ["08:00"]).valores.horarios).toEqual([]);
    expect(posologia("a cada 5 horas", ["08:00", "13:00"]).valores.horarios).toEqual([]);
  });
  it("uma hora inválida ou repetida descarta todas", () => {
    for (const ruim of ["24:00", "8:00", "08:60", "manhã", "08:00"]) expect(paraRascunho(item({ horarios: claro(["08:00", ruim]) })).valores.horarios, ruim).toEqual([]);
    expect(paraRascunho(item({ horarios: claro([]) })).conferir.horarios).toBeTruthy();
  });
  it("se necessário nunca recebe horário", () => {
    for (const texto of ["se necessário", "SOS", "S.O.S.", "se dor", "se houver febre", "em caso de enjoo", "6/6h se dor"]) {
      const r = posologia(texto, ["08:00"]);
      expect(r.valores.horarios, texto).toEqual([]);
      expect(r.conferir.horarios, texto).toMatch(/necessário/);
    }
    expect(paraRascunho(item({ uso: "se_necessario" })).valores.horarios).toEqual([]);
  });
  it("o que não é de todo dia não vira agenda diária", () => {
    for (const texto of ["1 vez por semana", "semanal", "em dias alternados", "dia sim, dia não", "às segundas", "a cada 15 dias", "de 48/48h", "uma vez por mês"]) {
      const r = posologia(texto, ["08:00"]);
      expect(r.valores.horarios, texto).toEqual([]);
      expect(r.conferir.horarios, texto).toMatch(/todo dia/);
    }
    expect(paraRascunho(item({ uso: "nao_diario" })).valores.horarios).toEqual([]);
    expect(paraRascunho(item({ uso: "incerto" })).valores.horarios).toEqual([]);
    expect(posologia("12/12h por 1 semana", ["08:00", "20:00"]).valores.horarios).toEqual(["08:00", "20:00"]);
  });
});

it("o esquema aceita campos nulos e recusa confiança desconhecida", () => {
  const vazio = { valor: null, confianca: "ausente" as const };
  expect(leituraReceita.safeParse({ remedios: [item({ dose: vazio })], avisos: null }).success).toBe(true);
  expect(leituraReceita.safeParse({ remedios: [{ ...item(), dose: { valor: "1", confianca: "talvez" } }], avisos: null }).success).toBe(false);
});

it("reconhece a imagem pelos bytes, não pelo nome", () => {
  const b = (...x: (number | string)[]) => Uint8Array.from(x.flatMap((v) => typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v]));
  expect(tipoDaImagem(b(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
  expect(tipoDaImagem(b(0x89, "PNG\r\n", 0x1a, "\n"))).toBe("image/png");
  expect(tipoDaImagem(b("RIFF", 1, 2, 3, 4, "WEBP"))).toBe("image/webp");
  for (const ruim of [b(), b(0xff, 0xd8), b("RIFF", 1, 2, 3, 4, "WAVE"), b("GIF89a"), b("<svg onload=x>"), b("%PDF-1.7")]) expect(tipoDaImagem(ruim)).toBeNull();
});
