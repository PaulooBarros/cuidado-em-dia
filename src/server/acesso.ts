import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Autor, Modo, Papel } from "@/lib/protocolo";
import { auth } from "./auth";
import { pool } from "./banco";

export class Recusa extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem); }
}
export const COOKIE_APARELHO = "cuidado_aparelho";
export const novoSegredo = () => randomBytes(32).toString("base64url");
export const resumo = (s: string) => createHash("sha256").update(s).digest("hex");

export async function exigirUsuario(req: Request) {
  const s = await auth.api.getSession({ headers: req.headers });
  if (!s) throw new Recusa(401, "Entre na sua conta para continuar.");
  return s.user;
}

export type Acesso = Autor & { familiaId: string; nome: string; sub: string };

/** Confere no banco a cada pedido: remover alguém vale na hora, sem esperar a sessão vencer. */
export async function exigirAcesso(req: Request, familiaId: string, modo: Modo): Promise<Acesso> {
  if (modo === "aparelho") {
    const token = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE_APARELHO}=([\\w-]+)`))?.[1];
    if (!token) throw new Recusa(401, "Este celular não está conectado.");
    const { rows } = await pool.query<{ id: string }>("update app.aparelhos set visto_em = now() where token_hash = $1 and familia_id = $2 returning id", [resumo(token), familiaId]);
    if (!rows[0]) throw new Recusa(403, "Este celular foi desconectado pela família.");
    return { modo, familiaId, nome: "Pessoa cuidada", sub: rows[0].id };
  }
  const u = await exigirUsuario(req);
  const { rows } = await pool.query<{ papel: Papel }>("select papel from app.membros where familia_id = $1 and usuario_id = $2", [familiaId, u.id]);
  if (!rows[0]) throw new Recusa(403, "Você não tem acesso a esta família.");
  return { modo, papel: rows[0].papel, familiaId, nome: u.name, sub: u.id };
}
export async function exigirPapel(req: Request, familiaId: string, papeis: Papel[]) {
  const a = await exigirAcesso(req, familiaId, "membro");
  if (a.modo !== "membro" || !papeis.includes(a.papel)) throw new Recusa(403, "Seu papel na família não permite isso.");
  return a;
}
