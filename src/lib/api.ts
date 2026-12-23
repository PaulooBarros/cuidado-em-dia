export class ErroApi extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem); }
}
/** `status` 0 é falta de conexão. */
export async function api<T = { ok: true }>(caminho: string, corpo?: unknown, metodo = corpo === undefined ? "GET" : "POST"): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/${caminho}`, { method: metodo, headers: corpo === undefined ? {} : { "Content-Type": "application/json" }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  } catch { throw new ErroApi(0, "Sem conexão. Verifique a internet e tente de novo."); }
  const json = await r.json().catch(() => null);
  if (!r.ok) throw new ErroApi(r.status, json?.erro ?? "Algo deu errado. Tente de novo.");
  return json as T;
}
