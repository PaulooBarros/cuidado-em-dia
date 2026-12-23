import { z } from "zod";
import { exigirPapel, novoSegredo, resumo } from "@/server/acesso";
import { pool } from "@/server/banco";
import { corpo, rota } from "@/server/rota";

/** O código só aparece aqui. No banco fica o resumo, vale uma vez e vence sozinho. */
export const POST = rota(async (req) => {
  const p = await corpo(req, z.discriminatedUnion("tipo", [
    z.object({ tipo: z.literal("aparelho"), familiaId: z.uuid() }),
    z.object({ tipo: z.literal("membro"), familiaId: z.uuid(), papel: z.enum(["cuidador", "leitor"]) }),
  ]));
  const a = await exigirPapel(req, p.familiaId, p.tipo === "aparelho" ? ["dono", "cuidador"] : ["dono"]);
  const codigo = novoSegredo();
  await pool.query("delete from app.convites where familia_id = $1 and (usado_em is not null or expira_em < now())", [p.familiaId]);
  const { rows } = await pool.query<{ expira_em: Date }>(
    "insert into app.convites (codigo_hash, familia_id, tipo, papel, criado_por, expira_em) values ($1, $2, $3, $4, $5, now() + $6::interval) returning expira_em",
    [resumo(codigo), p.familiaId, p.tipo, p.tipo === "membro" ? p.papel : null, a.sub, p.tipo === "aparelho" ? "15 minutes" : "3 days"]);
  return { codigo, expiraEm: rows[0].expira_em };
});
