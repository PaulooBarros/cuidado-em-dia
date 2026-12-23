import { z } from "zod";
import { PAPEIS } from "@/lib/protocolo";
import { exigirAcesso, exigirPapel, Recusa } from "@/server/acesso";
import { pool, transacao } from "@/server/banco";
import { corpo, rota } from "@/server/rota";

type Ctx = { params: Promise<{ id: string }> };
const idDe = async (ctx: Ctx) => {
  const r = z.uuid().safeParse((await ctx.params).id);
  if (!r.success) throw new Recusa(400, "Família inválida.");
  return r.data;
};

export const GET = rota<Ctx>(async (req, ctx) => {
  const id = await idDe(ctx);
  const a = await exigirAcesso(req, id, "membro");
  const [membros, aparelhos] = await Promise.all([
    pool.query(`select m.usuario_id as id, u.name as nome, m.papel, m.receber_avisos as "receberAvisos", m.usuario_id = $2 as voce
                from app.membros m join login."user" u on u.id = m.usuario_id where m.familia_id = $1 order by m.criado_em`, [id, a.sub]),
    pool.query(`select id, criado_em as "criadoEm", visto_em as "vistoEm" from app.aparelhos where familia_id = $1 order by criado_em`, [id]),
  ]);
  return { papel: a.modo === "membro" ? a.papel : null, membros: membros.rows, aparelhos: aparelhos.rows };
});

/** Trava a família para duas mudanças simultâneas não deixarem o grupo sem responsável. */
async function semDono(c: Parameters<Parameters<typeof transacao>[0]>[0], id: string) {
  const r = await c.query("select 1 from app.membros where familia_id = $1 and papel = 'dono' limit 1", [id]);
  if (!r.rows.length) throw new Recusa(409, "A família precisa ter pelo menos um responsável.");
}

export const PATCH = rota<Ctx>(async (req, ctx) => {
  const id = await idDe(ctx);
  const p = await corpo(req, z.union([z.object({ usuarioId: z.string(), papel: z.enum(PAPEIS) }), z.object({ receberAvisos: z.boolean() })]));
  if ("receberAvisos" in p) {
    const a = await exigirAcesso(req, id, "membro");
    await pool.query("update app.membros set receber_avisos = $3 where familia_id = $1 and usuario_id = $2", [id, a.sub, p.receberAvisos]);
    return;
  }
  await exigirPapel(req, id, ["dono"]);
  await transacao(async (c) => {
    await c.query("select 1 from app.familias where id = $1 for update", [id]);
    await c.query("update app.membros set papel = $3 where familia_id = $1 and usuario_id = $2", [id, p.usuarioId, p.papel]);
    await semDono(c, id);
  });
});

export const DELETE = rota<Ctx>(async (req, ctx) => {
  const id = await idDe(ctx);
  const p = await corpo(req, z.union([z.object({ usuarioId: z.string() }), z.object({ aparelhoId: z.uuid() })]));
  if ("aparelhoId" in p) {
    await exigirPapel(req, id, ["dono", "cuidador"]);
    await pool.query("delete from app.aparelhos where familia_id = $1 and id = $2", [id, p.aparelhoId]);
    return;
  }
  const a = await exigirAcesso(req, id, "membro");
  if (p.usuarioId !== a.sub) await exigirPapel(req, id, ["dono"]);
  await transacao(async (c) => {
    await c.query("select 1 from app.familias where id = $1 for update", [id]);
    await c.query("delete from app.membros where familia_id = $1 and usuario_id = $2", [id, p.usuarioId]);
    await semDono(c, id);
  });
});
