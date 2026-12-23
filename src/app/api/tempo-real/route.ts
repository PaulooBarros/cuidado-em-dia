import { SignJWT } from "jose";
import { z } from "zod";
import { exigirAcesso } from "@/server/acesso";
import { corpo, rota } from "@/server/rota";

const VALE_S = 600;

/** Passe curto que só permite escutar o canal desta família. */
export const POST = rota(async (req) => {
  const p = await corpo(req, z.object({ familiaId: z.uuid(), modo: z.enum(["membro", "aparelho"]) }));
  const a = await exigirAcesso(req, p.familiaId, p.modo);
  const token = await new SignJWT({ role: "authenticated", familia_id: a.familiaId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" }).setSubject(a.sub).setAudience("authenticated").setIssuedAt().setExpirationTime(`${VALE_S}s`)
    .sign(new TextEncoder().encode(process.env.SUPABASE_JWT_SECRET));
  return { token, valeS: VALE_S };
});
