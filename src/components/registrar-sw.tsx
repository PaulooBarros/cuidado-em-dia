"use client";
import { useEffect } from "react";

// Em desenvolvimento o service worker só cuida dos avisos. Guardar páginas ali mostraria código velho.
const EM_PRODUCAO = process.env.NODE_ENV === "production";
const ARQUIVO = EM_PRODUCAO ? "/sw.js" : "/sw.js?dev";

export async function obterRegistro(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register(ARQUIVO, { scope: "/", updateViaCache: "none" });
  return navigator.serviceWorker.ready;
}

export function RegistrarSw() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // Fora de produção, só troca um registro que já exista, para tirar de cena a versão que guarda páginas.
    const registrar = async () => {
      if (EM_PRODUCAO || (await navigator.serviceWorker.getRegistration())) await obterRegistro();
    };
    registrar().catch(() => {});
  }, []);
  return null;
}
