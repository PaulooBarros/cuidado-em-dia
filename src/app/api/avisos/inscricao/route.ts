import { z } from "zod";
import { enderecoDePush } from "@/lib/avisos";
import { exigirUsuario } from "@/server/acesso";
import { pool, transacao } from "@/server/banco";
import { corpo, rota } from "@/server/rota";

const MAX_APARELHOS = 10;
const endpoint = z.string().max(1000).refine(enderecoDePush);
const inscricao = z.object({
  endpoint,
  keys: z.object({ p256dh: z.string().regex(/^[\w-]{87}=?$/), auth: z.string().regex(/^[\w-]{22}(==)?$/) }),
});

export const POST = rota(async (req) => {
  const u = await exigirUsuario(req);
  const p = await corpo(req, inscricao);
  await transacao(async (c) => {
    // O endereço é do navegador: se outra pessoa entrou nele, os avisos passam a ser dela.
    await c.query(
      `insert into app.inscricoes_push (endpoint, usuario_id, chaves) values ($1, $2, $3)
       on conflict (endpoint) do update set usuario_id = excluded.usuario_id, chaves = excluded.chaves, criada_em = now()`,
      [p.endpoint, u.id, JSON.stringify(p.keys)]);
    // Passou do limite, sai o aparelho usado há mais tempo.
    await c.query(
      `delete from app.inscricoes_push where endpoint in
         (select endpoint from app.inscricoes_push where usuario_id = $1 order by criada_em desc, endpoint = $2 desc offset $3)`,
      [u.id, p.endpoint, MAX_APARELHOS]);
  });
});

export const DELETE = rota(async (req) => {
  const u = await exigirUsuario(req);
  const p = await corpo(req, z.object({ endpoint: z.string().max(1000) }));
  await pool.query("delete from app.inscricoes_push where endpoint = $1 and usuario_id = $2", [p.endpoint, u.id]);
});
