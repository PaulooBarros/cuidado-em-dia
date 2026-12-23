import type { Cor, Periodo, Remedio, TipoEvento, Unidade } from "./tipos";

export const PERIODO: Record<Periodo, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };
export const COR_HEX: Record<Cor, string> = {
  branco: "#F4F4F2", amarelo: "#FFC928", laranja: "#FF8A3D", rosa: "#F48FB1",
  vermelho: "#D93A3A", azul: "#4A8DF0", verde: "#4CAF6D",
};
const FEMININO: Partial<Record<Cor, string>> = { branco: "branca", amarelo: "amarela", vermelho: "vermelha" };
const NOME: Record<Unidade, [string, string]> = {
  comprimido: ["comprimido", "comprimidos"], capsula: ["cápsula", "cápsulas"], gota: ["gota", "gotas"], ml: ["ml", "ml"],
};
export const UNIDADE_ROTULO: Record<Unidade, string> = { comprimido: "Comprimido", capsula: "Cápsula", gota: "Gotas", ml: "Líquido (ml)" };
export const EVENTO: Record<TipoEvento, string> = { sentimento: "Como se sentiu", pressao: "Pressão", glicemia: "Glicemia", observacao: "Observação" };

type Qtd = Pick<Remedio, "quantidade" | "unidade">;
export const quantidade = ({ quantidade: q, unidade: u }: Qtd) =>
  `${q.toLocaleString("pt-BR")} ${NOME[u][q > 1 ? 1 : 0]}`;

const EXTENSO: Record<number, [string, string]> = { 0.5: ["meio", "meia"], 1: ["um", "uma"], 2: ["dois", "duas"] };

/** Frase dita em voz alta. Números viram palavras para a voz não ler "1" no gênero errado. */
export function fraseDoRemedio(r: Pick<Remedio, "quantidade" | "unidade" | "cor">, periodo: Periodo): string {
  const fem = r.unidade === "capsula" || r.unidade === "gota";
  const n = EXTENSO[r.quantidade]?.[fem ? 1 : 0] ?? r.quantidade.toLocaleString("pt-BR");
  const unidade = r.unidade === "ml" ? (r.quantidade > 1 ? "mililitros" : "mililitro") : NOME[r.unidade][r.quantidade > 1 ? 1 : 0];
  const cor = r.unidade === "comprimido" || r.unidade === "capsula"
    ? `, cor ${FEMININO[r.cor] ?? r.cor}` : "";
  const saudacao = { manha: "Bom dia", tarde: "Boa tarde", noite: "Boa noite" }[periodo];
  return `${saudacao}. Agora é hora de tomar ${n} ${unidade}${cor}. Depois de tomar, toque no botão verde.`;
}
