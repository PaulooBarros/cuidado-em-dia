import Dexie, { type EntityTable } from "dexie";
import { idDaDose } from "./doses";
import type { Modo, Papel, Tabela } from "./protocolo";
import { agoraLocal } from "./tempo";
import type { Evento, Marcacao, Momento, Pergunta, Pessoa, Remedio } from "./tipos";

/** Ligação deste aparelho com uma família no servidor. Sem ela, tudo fica só aqui. */
export type Conexao = { id: "atual"; familiaId: string; modo: Modo; papel: Papel | null; cursor: number };
/** O que mudou aqui e ainda não foi confirmado pelo servidor. Uma entrada por item: só o último valor importa. */
export type Pendente = { chave: string; tabela: Tabela; id: string; alteradoEm: string };

type Linhas = { pessoa: Pessoa; remedios: Remedio; marcacoes: Marcacao; eventos: Evento; perguntas: Pergunta };

/** O aparelho grava primeiro aqui (IndexedDB), por isso funciona sem internet. */
export const banco = new Dexie("cuidado-em-dia") as Dexie & { [T in Tabela]: EntityTable<Linhas[T], "id"> } & {
  conexao: EntityTable<Conexao, "id">;
  fila: EntityTable<Pendente, "chave">;
};
banco.version(1).stores({ pessoa: "id", remedios: "id", marcacoes: "id, remedioId, previstaPara", eventos: "id, em", perguntas: "id, criadaEm" });
banco.version(2).stores({ conexao: "id", fila: "chave" });

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

let aoMudar = () => {};
/** A sincronização se registra aqui para ser avisada de cada gravação. */
export const quandoMudar = (fn: () => void) => { aoMudar = fn; };

async function enfileirar(tabela: Tabela, id: string) {
  if (await banco.conexao.get("atual")) await banco.fila.put({ chave: `${tabela}/${id}`, tabela, id, alteradoEm: new Date().toISOString() });
}
/** Dado e fila na mesma transação: não existe mudança salva que fique de fora do envio. */
export async function gravar<T extends Tabela>(tabela: T, item: Linhas[T]) {
  await banco.transaction("rw", [banco[tabela], banco.fila, banco.conexao], async () => {
    await (banco.table(tabela)).put(item);
    await enfileirar(tabela, item.id);
  });
  aoMudar();
}
export async function apagar(tabela: Exclude<Tabela, "pessoa">, id: string) {
  await banco.transaction("rw", [banco[tabela], banco.fila, banco.conexao], async () => {
    await banco.table(tabela).delete(id);
    await enfileirar(tabela, id);
  });
  aoMudar();
}

/** O id vem da dose: tocar duas vezes, ou em dois aparelhos, não cria duas marcações. */
export const marcarDose = (remedioId: string, previstaPara: Momento, por: Marcacao["por"]) =>
  gravar("marcacoes", { id: idDaDose(remedioId, previstaPara), remedioId, previstaPara, marcadaEm: agoraLocal(), por });
export const desmarcarDose = (id: string) => apagar("marcacoes", id);
export const registrarEvento = (e: Omit<Evento, "id" | "em">) => gravar("eventos", { ...e, id: novoId(), em: agoraLocal() });

export const tabelasDeDados = () => [banco.pessoa, banco.remedios, banco.marcacoes, banco.eventos, banco.perguntas];
/** Limpa este aparelho. O que já está no servidor continua lá. */
export const apagarTudo = () => {
  const todas = [...tabelasDeDados(), banco.conexao, banco.fila];
  return banco.transaction("rw", todas, async () => { await Promise.all(todas.map((t) => t.clear())); });
};

export async function carregarExemplo() {
  const { criarExemplo } = await import("./exemplo");
  const e = criarExemplo(agoraLocal());
  await apagarTudo();
  await banco.transaction("rw", tabelasDeDados(), async () => {
    await banco.pessoa.add(e.pessoa);
    await banco.remedios.bulkAdd(e.remedios);
    await banco.marcacoes.bulkAdd(e.marcacoes);
    await banco.eventos.bulkAdd(e.eventos);
    await banco.perguntas.bulkAdd(e.perguntas);
  });
}
