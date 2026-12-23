import { timingSafeEqual } from "node:crypto";
import { Recusa, resumo } from "@/server/acesso";
import { verificarAvisos } from "@/server/avisos";
import { rota } from "@/server/rota";

export const maxDuration = 60;

/** Compara os resumos, que têm sempre o mesmo tamanho, em tempo constante. */
const iguais = (a: string, b: string) => timingSafeEqual(Buffer.from(resumo(a)), Buffer.from(resumo(b)));

export const POST = rota(async (req) => {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) throw new Recusa(503, "Tarefa não configurada.");
  if (!iguais(req.headers.get("authorization") ?? "", `Bearer ${segredo}`)) throw new Recusa(401, "Não autorizado.");
  return verificarAvisos();
});
