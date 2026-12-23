import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { Recusa } from "./acesso";

const LIMITE = 4_500_000;

/** Trata erros de um jeito só e barra pedidos de outros sites nas rotas que alteram algo. */
export function rota<C = unknown>(fn: (req: Request, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C) => {
    try {
      if (req.method !== "GET") {
        const origem = req.headers.get("origin");
        if (origem && new URL(origem).host !== req.headers.get("host")) throw new Recusa(403, "Origem não permitida.");
      }
      const r = await fn(req, ctx);
      const res = r instanceof Response ? r : NextResponse.json(r ?? { ok: true });
      res.headers.set("Cache-Control", "no-store");
      return res;
    } catch (e) {
      if (e instanceof Recusa) return NextResponse.json({ erro: e.message }, { status: e.status });
      console.error("erro na rota", new URL(req.url).pathname, e instanceof Error ? e.message : "desconhecido");
      return NextResponse.json({ erro: "Algo deu errado. Tente de novo." }, { status: 500 });
    }
  };
}
export async function corpo<T extends z.ZodType>(req: Request, esquema: T): Promise<z.infer<T>> {
  if (Number(req.headers.get("content-length") ?? 0) > LIMITE) throw new Recusa(413, "Envio grande demais.");
  const texto = await req.text();
  if (texto.length > LIMITE) throw new Recusa(413, "Envio grande demais.");
  let json: unknown;
  try { json = JSON.parse(texto); } catch { throw new Recusa(400, "Pedido inválido."); }
  const r = esquema.safeParse(json);
  if (!r.success) throw new Recusa(400, "Pedido inválido.");
  return r.data;
}
