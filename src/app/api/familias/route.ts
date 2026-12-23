import { z } from "zod";
import { exigirUsuario, Recusa } from "@/server/acesso";
import { pool, transacao } from "@/server/banco";
import { corpo, rota } from "@/server/rota";

export const GET = rota(async (req) => {
  const u = await exigirUsuario(req);
  const { rows } = await pool.query(
    `select m.familia_id as "familiaId", m.papel, coalesce(r.dados ->> 'nome', 'Família sem nome') as nome
     from app.membros m left join app.registros r on r.familia_id = m.familia_id and r.tabela = 'pessoa' and r.id = 'principal'
     where m.usuario_id = $1 order by m.criado_em`, [u.id]);
  return { familias: rows };
});

const fusoValido = (f: string) => { try { new Intl.DateTimeFormat("pt-BR", { timeZone: f }); return true; } catch { return false; } };

export const POST = rota(async (req) => {
  const u = await exigirUsuario(req);
  const { fuso } = await corpo(req, z.object({ consentimento: z.literal(true), fuso: z.string().max(60).refine(fusoValido) }));
  return transacao(async (c) => {
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [u.id]);
    const n = await c.query("select 1 from app.membros where usuario_id = $1", [u.id]);
    if (n.rows.length >= 10) throw new Recusa(409, "Você já participa de 10 famílias.");
    const { rows } = await c.query<{ id: string }>("insert into app.familias (fuso) values ($1) returning id", [fuso]);
    await c.query("insert into app.membros (familia_id, usuario_id, papel) values ($1, $2, 'dono')", [rows[0].id, u.id]);
    return { familiaId: rows[0].id, papel: "dono" };
  });
});
