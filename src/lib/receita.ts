import { z } from "zod";
import { UNIDADES, type Unidade } from "./tipos";

/** O que a leitura da foto devolve. Os limites do app ficam em paraRascunho: um item ruim não pode derrubar a leitura inteira. */
const lido = <T extends z.ZodType>(valor: T) => z.object({ valor: valor.nullable(), confianca: z.enum(["claro", "duvidoso", "ausente"]) });

export const itemLido = z.object({
  textoOriginal: z.string().describe("Transcrição literal de tudo o que a receita diz sobre este remédio."),
  legivel: z.boolean().describe("false se o trecho não puder ser lido com segurança."),
  nome: lido(z.string()),
  dose: lido(z.string()).describe("Concentração com a unidade, copiada como está. Ex.: 50 mg."),
  quantidade: lido(z.number()).describe("Quanto tomar de cada vez, em número."),
  unidade: lido(z.enum([...UNIDADES, "outra"])),
  uso: z.enum(["todo_dia", "se_necessario", "nao_diario", "incerto"]),
  horarios: lido(z.array(z.string())).describe("Horas no formato HH:MM."),
  origemHorarios: z.enum(["escritos", "calculados", "nenhum"]).describe("escritos só se as horas aparecem na receita."),
  observacoes: z.string().nullable().describe("Duração, jejum e outras instruções escritas, ou o motivo da dúvida."),
});
export const leituraReceita = z.object({
  remedios: z.array(itemLido),
  avisos: z.string().nullable().describe("Trechos da receita que podem ser remédios e não foram lidos."),
});
export type ItemLido = z.infer<typeof itemLido>;
export type LeituraReceita = z.infer<typeof leituraReceita>;

export type CampoRascunho = "nome" | "dose" | "quantidade" | "unidade" | "horarios";
/** Vazio ("", null ou []) quer dizer: a pessoa precisa preencher. */
export type Rascunho = {
  valores: { nome: string; dose: string; quantidade: number | null; unidade: Unidade | null; horarios: string[] };
  conferir: Partial<Record<CampoRascunho, string>>;
};

const simples = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** O valor precisa estar escrito na transcrição, inteiro: "5 mg" não vale para "25 mg" nem para "5 mg/ml". */
function estaEscrito(valor: string, texto: string) {
  const partes = simples(valor).match(/\d+|\p{L}+|[^\s\d\p{L}]/gu);
  if (!partes) return false;
  return new RegExp(`(?<!\\p{L}|\\d|\\d[.,/])${partes.map(escapar).join("\\s*")}(?!\\p{L}|\\d|[.,]\\d|\\s*/)`, "u").test(simples(texto));
}

/** Números que falam de outra coisa: concentração, vezes ao dia, intervalo, duração. */
const NAO_E_QUANTIDADE = "(?!\\s*(?:m?c?g\\b|ui\\b|%|x\\b|vez|hs?\\b|hrs\\b|hora|dias?\\b|seman|mes|em\\b))";
const PALAVRA: Record<number, string> = { 1: "uma?", 2: "dois|duas", 3: "tres", 4: "quatro", 5: "cinco", 6: "seis", 7: "sete", 8: "oito", 9: "nove", 10: "dez" };
function quantidadeEscrita(n: number, texto: string) {
  const t = simples(texto);
  const inteiro = Math.floor(n);
  const metade = "(?:½|1\\s*/\\s*2|mei[oa])";
  const numero = `(?<![\\d/]|\\d[.,])0*${inteiro}(?!\\d|[.,]\\d|\\s*/)`;
  const palavra = PALAVRA[inteiro] ? `|\\b(?:${PALAVRA[inteiro]})\\b` : "";
  if (Number.isInteger(n)) return new RegExp(`(?:${numero}${palavra})${NAO_E_QUANTIDADE}(?!\\s*(?:e\\s*)?${metade})`).test(t);
  if (new RegExp(`(?<![\\d/]|\\d[.,])0*${inteiro}[.,]50*(?!\\d)`).test(t)) return true;
  return inteiro === 0 ? new RegExp(`(?<!\\d\\s*|\\be\\s*)${metade}`).test(t) : new RegExp(`(?:${numero}${palavra})\\s*(?:e\\s*)?${metade}`).test(t);
}

const SE_NECESSARIO = /\bs\.?\s?o\.?\s?s\b|se (?:for )?(?:necessario|preciso)|\bs\/\s?n\b|\bse (?:houver |tiver |sentir )?(?:dor|febre|nausea|enjoo|vomito|tontura|crise|falta de ar)|em caso de|quando (?:necessario|precisar|tiver|houver)/;
const NAO_DIARIO = /(?<!(?:por|durante) (?:1|uma) )seman(?:a\b|al|ais)|\b(?:36|48|72|96)\s*(?:h|hs|horas)\b|quinzen|mensal|(?:por|ao|cada) mes\b|dias? alternados?|dia sim|\b(?:segunda|terca|quarta|quinta|sexta)s?(?:\s?-?\s?feiras?)?\b|\bsabados?\b|\bdomingos?\b|cada (?:\d+|dois|tres|quatro|cinco|seis|sete|quinze) dias/;

function intervaloEscrito(t: string) {
  const m = t.match(/\b(\d{1,2})\s*(?:h|hs|hrs|horas?)?\s*(?:em|\/|-)\s*(\d{1,2})\s*(?:h|hs|hrs|horas?)\b/);
  if (m && Number(m[1]) === Number(m[2])) return Number(m[1]);
  const cada = t.match(/\ba?\s*cada\s*(\d{1,3})\s*(?:h|horas?)/);
  return cada ? Number(cada[1]) : undefined;
}
function vezesAoDia(t: string) {
  const m = t.match(/\b(\d{1,2}|uma|duas|tres|quatro)\s*(?:x|vez(?:es)?)\s*(?:ao|por|\/|no)\s*dia/);
  return m ? ({ uma: 1, duas: 2, tres: 3, quatro: 4 }[m[1]] ?? Number(m[1])) : undefined;
}
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const horaEscrita = (h: string, t: string) => {
  const [hora, min] = h.split(":");
  return new RegExp(`(?<![\\d:/]|\\d[.,])0?${Number(hora)}${min === "00" ? "(?!\\d|\\s*[:h]\\s*(?!00)\\d|[.,/]\\d|\\s*(?:m?c?g|ui|ml|x|vez|dia|%|c))" : `\\s*[:h]\\s*${min}(?!\\d)`}`).test(t);
};

const DUVIDA = "A leitura ficou em dúvida. Copie da receita.";
const AUSENTE = "Não aparece na receita. Preencha você.";
const DIFERE = "A leitura não bate com o texto da receita. Copie da receita.";

function lerHorarios(item: ItemLido): { horarios: string[]; motivo?: string } {
  const vazio = (motivo: string) => ({ horarios: [], motivo });
  const t = simples(item.textoOriginal);
  if (item.uso === "se_necessario" || SE_NECESSARIO.test(t)) return vazio("É para usar só se necessário, sem horário fixo. Pergunte ao médico antes de colocar na agenda.");
  if (item.uso === "nao_diario" || NAO_DIARIO.test(t)) return vazio("Não parece ser de todo dia, e a agenda do app repete todos os dias. Confirme com o médico ou o farmacêutico.");
  if (item.uso !== "todo_dia") return vazio("Não ficou claro se é para todo dia. Confira na receita.");
  const { valor, confianca } = item.horarios;
  if (confianca === "ausente" || !valor?.length) return vazio("A receita não diz a hora. Escolha os horários.");
  if (confianca !== "claro") return vazio(DUVIDA);
  // Uma hora inválida descarta todas: mostrar só parte delas esconderia uma dose.
  if (valor.length > 24 || valor.some((h) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(h)) || new Set(valor).size !== valor.length) return vazio(DUVIDA);
  const horarios = [...valor].sort();
  const intervalo = intervaloEscrito(t);
  if (intervalo !== undefined) {
    if (intervalo < 1 || 24 % intervalo || horarios.length !== 24 / intervalo || horarios.some((h, i) => i > 0 && minutos(h) - minutos(horarios[i - 1]) !== intervalo * 60)) return vazio(DIFERE);
  }
  const vezes = vezesAoDia(t);
  if (vezes !== undefined && vezes !== horarios.length) return vazio(DIFERE);
  if (intervalo !== undefined || item.origemHorarios !== "escritos" || !horarios.every((h) => horaEscrita(h, t)))
    return { horarios, motivo: "Horários sugeridos, a receita não diz a hora exata. Ajuste à rotina e confirme." };
  return { horarios };
}

/** Na dúvida o campo fica vazio. Um palpite preenchido passa despercebido, um campo vazio não. */
export function paraRascunho(item: ItemLido): Rascunho {
  const valores: Rascunho["valores"] = { nome: "", dose: "", quantidade: null, unidade: null, horarios: [] };
  if (!item.legivel) {
    const motivo = "Trecho difícil de ler. Copie da receita ou confirme com o farmacêutico.";
    return { valores, conferir: { nome: motivo, dose: motivo, quantidade: motivo, unidade: motivo, horarios: motivo } };
  }
  const conferir: Rascunho["conferir"] = {};
  const texto = item.textoOriginal;
  const aceitar = <T>(campo: CampoRascunho, { valor, confianca }: { valor: T | null; confianca: string }, problema: (v: T) => string | false, usar: (v: T) => void) => {
    const motivo = confianca === "ausente" || valor === null || valor === "" ? AUSENTE : confianca !== "claro" ? DUVIDA : problema(valor);
    if (motivo) conferir[campo] = motivo; else usar(valor as T);
  };

  aceitar("nome", item.nome, (v) => v.trim().length > 60 ? "Nome longo demais. Escreva como está na caixa." : !estaEscrito(v, texto) && DIFERE, (v) => { valores.nome = v.trim(); });
  aceitar("dose", item.dose, (v) => {
    if (v.trim().length > 30) return "Texto longo demais. Escreva só a dose.";
    if (!/\d/.test(v) || !/[\p{L}%]/u.test(v)) return "A dose está sem número ou sem unidade. Confira na receita.";
    return !estaEscrito(v, texto) && DIFERE;
  }, (v) => { valores.dose = v.trim(); });
  aceitar("unidade", item.unidade, (v) => !(UNIDADES as readonly string[]).includes(v) && "O app ainda não tem esse tipo de remédio. Confira na receita.", (v) => { valores.unidade = v as Unidade; });
  aceitar("quantidade", item.quantidade, (v) => {
    if (!Number.isFinite(v) || v < 0.5 || v > 100 || !Number.isInteger(v * 2)) return "Quantidade fora do que o app aceita. Confira na receita.";
    if (!Number.isInteger(v) && (valores.unidade === "capsula" || valores.unidade === "gota")) return "Cápsulas e gotas não podem ser divididas. Confira na receita.";
    return !quantidadeEscrita(v, texto) && DIFERE;
  }, (v) => { valores.quantidade = v; });

  const { horarios, motivo } = lerHorarios(item);
  valores.horarios = horarios;
  if (motivo) conferir.horarios = motivo;
  return { valores, conferir };
}

export const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp"] as const;
export type TipoImagem = (typeof TIPOS_IMAGEM)[number];
/** Olha os primeiros bytes. O tipo que o navegador declara pode estar errado ou ser falso. */
export function tipoDaImagem(b: Uint8Array): TipoImagem | null {
  const tem = (inicio: number, ...bytes: number[]) => b.length >= inicio + bytes.length && bytes.every((x, i) => b[inicio + i] === x);
  if (tem(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (tem(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (tem(0, 0x52, 0x49, 0x46, 0x46) && tem(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}
