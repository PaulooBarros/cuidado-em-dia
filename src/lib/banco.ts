import Dexie, { type EntityTable } from "dexie";
import { idDaDose } from "./doses";
import { agoraLocal } from "./tempo";
import type { Evento, Marcacao, Momento, Pergunta, Pessoa, Remedio } from "./tipos";

/** Tudo fica no navegador (IndexedDB). Nenhum dado de saúde sai do aparelho. */
export const banco = new Dexie("cuidado-em-dia") as Dexie & {
  pessoa: EntityTable<Pessoa, "id">;
  remedios: EntityTable<Remedio, "id">;
  marcacoes: EntityTable<Marcacao, "id">;
  eventos: EntityTable<Evento, "id">;
  perguntas: EntityTable<Pergunta, "id">;
};
banco.version(1).stores({ pessoa: "id", remedios: "id", marcacoes: "id, remedioId, previstaPara", eventos: "id, em", perguntas: "id, criadaEm" });

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** `put` com id derivado da dose: tocar duas vezes não cria duas marcações. */
export const marcarDose = (remedioId: string, previstaPara: Momento, por: Marcacao["por"]) =>
  banco.marcacoes.put({ id: idDaDose(remedioId, previstaPara), remedioId, previstaPara, marcadaEm: agoraLocal(), por });
export const desmarcarDose = (id: string) => banco.marcacoes.delete(id);
export const registrarEvento = (e: Omit<Evento, "id" | "em">) => banco.eventos.add({ ...e, id: novoId(), em: agoraLocal() });

const tabelas = () => [banco.pessoa, banco.remedios, banco.marcacoes, banco.eventos, banco.perguntas];
export const apagarTudo = () =>
  banco.transaction("rw", tabelas(), async () => { await Promise.all(tabelas().map((t) => t.clear())); });

export async function carregarExemplo() {
  const { criarExemplo } = await import("./exemplo");
  const e = criarExemplo(agoraLocal());
  await banco.transaction("rw", tabelas(), async () => {
    await Promise.all(tabelas().map((t) => t.clear()));
    await banco.pessoa.add(e.pessoa);
    await banco.remedios.bulkAdd(e.remedios);
    await banco.marcacoes.bulkAdd(e.marcacoes);
    await banco.eventos.bulkAdd(e.eventos);
    await banco.perguntas.bulkAdd(e.perguntas);
  });
}
