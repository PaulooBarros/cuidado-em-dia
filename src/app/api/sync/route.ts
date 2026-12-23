import { pedidoSync, type Mudanca } from "@/lib/protocolo";
import { exigirAcesso } from "@/server/acesso";
import { corpo, rota } from "@/server/rota";
import { sincronizar } from "@/server/sincronia";

export const POST = rota(async (req) => {
  const p = await corpo(req, pedidoSync);
  return sincronizar(await exigirAcesso(req, p.familiaId, p.modo), p.cursor, p.mudancas as Mudanca[]);
});
