import { z } from "zod";
import { CORES, UNIDADES } from "./tipos";

/** Contrato entre aparelho e servidor. O mesmo esquema valida os dois lados. */
export const PAPEIS = ["dono", "cuidador", "leitor"] as const;
export type Papel = (typeof PAPEIS)[number];
export type Modo = "membro" | "aparelho";
export const PAPEL_NOME: Record<Papel, string> = { dono: "Responsável", cuidador: "Cuidador", leitor: "Só acompanha" };
export const PAPEL_EXPLICA: Record<Papel, string> = {
  dono: "Faz tudo, inclusive convidar e remover pessoas.",
  cuidador: "Marca doses, edita remédios e anota no diário.",
  leitor: "Vê tudo, mas não altera nada.",
};

export const TABELAS = ["pessoa", "remedios", "marcacoes", "eventos", "perguntas"] as const;
export type Tabela = (typeof TABELAS)[number];

const momento = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
const id = z.string().min(1).max(120);
const por = z.enum(["pessoa", "familia"]);
const midia = (tipo: RegExp, max: number) => z.object({ tipo: z.string().max(80).regex(tipo), base64: z.string().max(max) });

export const ESQUEMAS = {
  pessoa: z.object({ id: z.literal("principal"), nome: z.string().min(1).max(60), contatoNome: z.string().max(60), contatoTelefone: z.string().max(30), exemplo: z.boolean() }),
  remedios: z.object({
    id, nome: z.string().min(1).max(60), dose: z.string().max(30), quantidade: z.number().min(0.5).max(100), unidade: z.enum(UNIDADES), cor: z.enum(CORES),
    vigencias: z.array(z.object({ desde: momento, horarios: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1).max(24) })).min(1).max(500),
    encerradoEm: momento.optional(),
    foto: midia(/^image\/(jpeg|png|webp)$/, 1_200_000).optional(),
    audio: midia(/^audio\/[\w.+-]+(;\s*codecs=[\w.,"-]+)?$/, 1_600_000).optional(),
  }),
  marcacoes: z.object({ id, remedioId: id, previstaPara: momento, marcadaEm: momento, por }).refine((m) => m.id === `${m.remedioId}|${m.previstaPara}`),
  eventos: z.object({ id, em: momento, tipo: z.enum(["sentimento", "pressao", "glicemia", "observacao"]), texto: z.string().min(1).max(400), por }),
  perguntas: z.object({ id, texto: z.string().min(1).max(300), criadaEm: momento }),
} satisfies Record<Tabela, z.ZodType>;

export const pedidoSync = z.object({
  familiaId: z.uuid(), modo: z.enum(["membro", "aparelho"]), cursor: z.number().int().min(0),
  mudancas: z.array(z.object({ tabela: z.enum(TABELAS), id, dados: z.unknown(), alteradoEm: z.iso.datetime() })).max(100),
});
export type Mudanca = { tabela: Tabela; id: string; dados: unknown; alteradoEm: string };
export type Recebida = { tabela: Tabela; id: string; dados: unknown; autor: string };
export type RespostaSync = { cursor: number; mais: boolean; mudancas: Recebida[]; recusadas: number; papel: Papel | null };

export type Autor = { modo: "aparelho" } | { modo: "membro"; papel: Papel };

/** O celular da pessoa só vê o necessário para tomar o remédio. Diário e perguntas ficam com a família. */
export const tabelasVisiveis = (a: Autor): readonly Tabela[] => (a.modo === "aparelho" ? ["pessoa", "remedios", "marcacoes"] : TABELAS);

export function podeAlterar(a: Autor, tabela: Tabela, registro: object | null): boolean {
  if (a.modo === "membro") return a.papel !== "leitor";
  const dados = registro as { por?: string; tipo?: string } | null;
  if (tabela === "marcacoes") return dados === null || dados.por === "pessoa";
  return tabela === "eventos" && dados?.por === "pessoa" && dados.tipo === "sentimento";
}
