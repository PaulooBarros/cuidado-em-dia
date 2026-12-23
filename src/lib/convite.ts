import { useSyncExternalStore } from "react";
const CHAVE = "cuidado-convite";
/** O código vem depois do # para nunca chegar aos registros do servidor. Fica na aba enquanto a pessoa cria a conta. */
function ler() {
  const h = location.hash.slice(1);
  try { if (h) sessionStorage.setItem(CHAVE, h); return h || sessionStorage.getItem(CHAVE) || ""; } catch { return h; }
}
const assinar = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
export const useCodigo = () => useSyncExternalStore(assinar, ler, () => null);
export const esquecerCodigo = () => { try { sessionStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ } };
