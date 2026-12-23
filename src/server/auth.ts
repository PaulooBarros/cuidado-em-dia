import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { Pool } from "pg";
import { transacao } from "./banco";

export const auth = betterAuth({
  database: new Pool({ connectionString: process.env.DATABASE_URL, options: "-c search_path=login", max: 5 }),
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  rateLimit: { enabled: process.env.DESLIGAR_LIMITE !== "1", storage: "database" },
  user: {
    deleteUser: {
      enabled: true,
      // Apaga as famílias em que a pessoa está sozinha. Se há outros cuidadores, exige passar o posto antes.
      beforeDelete: async (usuario) => {
        await transacao(async (c) => {
          const { rows } = await c.query<{ familia_id: string; outros: number; donos: number }>(
            `select m.familia_id,
                    (select count(*)::int from app.membros o where o.familia_id = m.familia_id and o.usuario_id <> $1) outros,
                    (select count(*)::int from app.membros o where o.familia_id = m.familia_id and o.usuario_id <> $1 and o.papel = 'dono') donos
             from app.membros m where m.usuario_id = $1 and m.papel = 'dono'`, [usuario.id]);
          if (rows.some((r) => r.outros > 0 && r.donos === 0))
            throw new APIError("BAD_REQUEST", { message: "Antes de excluir a conta, torne outra pessoa responsável pela família." });
          await c.query("delete from app.familias where id = any($1::uuid[])", [rows.filter((r) => r.outros === 0).map((r) => r.familia_id)]);
        });
      },
    },
  },
});
