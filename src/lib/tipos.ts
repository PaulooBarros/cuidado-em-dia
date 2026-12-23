/** Datas e horas são texto local ("2026-01-31T08:00"): ordenam sozinhas e não mudam com fuso. */
export type Momento = string;
export type Periodo = "manha" | "tarde" | "noite";

export const UNIDADES = ["comprimido", "capsula", "gota", "ml"] as const;
export const CORES = ["branco", "amarelo", "laranja", "rosa", "vermelho", "azul", "verde"] as const;
export type Unidade = (typeof UNIDADES)[number];
export type Cor = (typeof CORES)[number];

export type Pessoa = {
  id: "principal";
  nome: string;
  contatoNome: string;
  contatoTelefone: string;
  exemplo: boolean;
};

/** Horários valem a partir de um momento. Mudar o horário hoje não reescreve o histórico. */
export type Vigencia = { desde: Momento; horarios: string[] };

export type Remedio = {
  id: string;
  nome: string;
  dose: string;
  quantidade: number;
  unidade: Unidade;
  cor: Cor;
  vigencias: Vigencia[];
  encerradoEm?: Momento;
  foto?: Blob;
  audio?: Blob;
};

export type Marcacao = {
  id: string;
  remedioId: string;
  previstaPara: Momento;
  marcadaEm: Momento;
  por: "pessoa" | "familia";
  /** Nome de quem registrou. Vem do servidor, só existe com a família conectada. */
  autor?: string;
};

export type TipoEvento = "sentimento" | "pressao" | "glicemia" | "observacao";
export type Evento = { id: string; em: Momento; tipo: TipoEvento; texto: string; por: "pessoa" | "familia"; autor?: string };
export type Pergunta = { id: string; texto: string; criadaEm: Momento };

export type Situacao = "marcada" | "agora" | "depois" | "nao_marcada";
export type Dose = { id: string; remedio: Remedio; previstaPara: Momento; situacao: Situacao; marcacao?: Marcacao };
