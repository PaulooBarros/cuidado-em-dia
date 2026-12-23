"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { banco } from "./banco";
import { agoraLocal } from "./tempo";
import { temVozPt } from "./voz";

function assinarRelogio(avisar: () => void) {
  const t = setInterval(avisar, 10_000);
  document.addEventListener("visibilitychange", avisar);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", avisar); };
}
/** Hora local, atualizada a cada minuto. É nula no servidor, que não sabe o fuso da pessoa. */
export const useAgora = () => useSyncExternalStore(assinarRelogio, agoraLocal, () => null);

function assinarVozes(avisar: () => void) {
  if (!("speechSynthesis" in window)) return () => {};
  speechSynthesis.addEventListener("voiceschanged", avisar);
  return () => speechSynthesis.removeEventListener("voiceschanged", avisar);
}
/** As vozes do aparelho podem chegar depois da página; por isso é uma assinatura. */
export const useTemVozPt = () => useSyncExternalStore(assinarVozes, temVozPt, () => true);

/** `undefined` enquanto carrega. */
export function useDados() {
  return useLiveQuery(async () => {
    const [pessoa, remedios, marcacoes, eventos, perguntas] = await Promise.all([
      banco.pessoa.get("principal"), banco.remedios.toArray(), banco.marcacoes.toArray(),
      banco.eventos.orderBy("em").reverse().toArray(), banco.perguntas.orderBy("criadaEm").toArray(),
    ]);
    return { pessoa: pessoa ?? null, remedios, marcacoes, eventos, perguntas };
  });
}
export type Dados = NonNullable<ReturnType<typeof useDados>>;

/** Endereço temporário para uma foto guardada, liberado ao sair da tela. */
export function useUrlDoBlob(blob?: Blob) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : undefined), [blob]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}
