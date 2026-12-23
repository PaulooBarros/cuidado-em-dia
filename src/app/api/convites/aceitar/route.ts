import { NextResponse } from "next/server";
import { z } from "zod";
import type { Papel } from "@/lib/protocolo";
import { COOKIE_APARELHO, exigirUsuario, novoSegredo, Recusa, resumo } from "@/server/acesso";
import { transacao } from "@/server/banco";
import { corpo, rota } from "@/server/rota";

export const POST = rota(async (req) => {
  const p = await corpo(req, z.object({ codigo: z.string().min(20).max(100), tipo: z.enum(["membro", "aparelho"]), consentimento: z.literal(true) }));
  const usuario = p.tipo === "membro" ? await exigirUsuario(req) : null;
  return transacao(async (c) => {
    // O update condicional garante uso único mesmo com dois toques ao mesmo tempo.
    const { rows } = await c.query<{ familia_id: string; papel: Papel }>(
      "update app.convites set usado_em = now() where codigo_hash = $1 and tipo = $2 and usado_em is null and expira_em > now() returning familia_id, papel", [resumo(p.codigo), p.tipo]);
    if (!rows[0]) throw new Recusa(410, "Este convite já foi usado ou venceu. Peça um novo.");
    const { familia_id: familiaId, papel } = rows[0];
    if (usuario) {
      const m = await c.query<{ papel: Papel }>(
        `insert into app.membros (familia_id, usuario_id, papel) values ($1, $2, $3)
         on conflict (familia_id, usuario_id) do update set familia_id = excluded.familia_id returning papel`, [familiaId, usuario.id, papel]);
      return { familiaId, papel: m.rows[0].papel };
    }
    const token = novoSegredo();
    await c.query("insert into app.aparelhos (familia_id, token_hash) values ($1, $2)", [familiaId, resumo(token)]);
    const res = NextResponse.json({ familiaId });
    res.cookies.set(COOKIE_APARELHO, token, { httpOnly: true, sameSite: "lax", secure: process.env.BETTER_AUTH_URL?.startsWith("https:") ?? true, path: "/api", maxAge: 60 * 60 * 24 * 365 });
    return res;
  });
});
