"use client";
import { Bell, BellOff } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { api, ErroApi } from "@/lib/api";
import { obterRegistro } from "./registrar-sw";
import { Botao } from "./ui";

const CHAVE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

type Estado = "verificando" | "instalar" | "sem_suporte" | "sem_chave" | "bloqueado" | "desligado" | "ligado";

const EXPLICA: Partial<Record<Estado, string>> = {
  instalar: "No iPhone e no iPad, os avisos só funcionam com o app na tela de início. No Safari, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o app por lá.",
  sem_suporte: "Este navegador não recebe avisos. Tente pelo Chrome, Edge, Firefox ou Safari atualizado.",
  sem_chave: "Os avisos ainda não foram configurados neste site.",
  bloqueado: "As notificações deste site estão bloqueadas. Libere nas configurações do navegador e volte a esta página.",
  desligado: "Os avisos estão desligados neste aparelho.",
  ligado: "Os avisos estão ligados neste aparelho.",
};

const inscricaoAtual = async () => (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null;

function semSuporte(): Estado | null {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return null;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return apple && !matchMedia("(display-mode: standalone)").matches ? "instalar" : "sem_suporte";
}

async function verificar(receberAvisos: boolean): Promise<Estado> {
  const falta = semSuporte();
  if (falta) return falta;
  if (!CHAVE) return "sem_chave";
  if (Notification.permission === "denied") return "bloqueado";
  return receberAvisos && (await inscricaoAtual()) ? "ligado" : "desligado";
}

const bytes = (base64url: string) =>
  Uint8Array.from(atob(base64url.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Tira só este aparelho da lista. Chame também ao sair da conta, antes de encerrar a sessão. */
export async function desinscreverAparelho() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
  const i = await inscricaoAtual();
  if (!i) return;
  await api("avisos/inscricao", { endpoint: i.endpoint }, "DELETE").catch(() => {});
  await i.unsubscribe();
}

export function AtivarAvisos({ familiaId, receberAvisos, aoMudar }: {
  familiaId: string; receberAvisos: boolean; aoMudar: (receber: boolean) => void;
}) {
  const id = useId();
  const [estado, setEstado] = useState<Estado>("verificando");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let vale = true;
    const conferir = async () => {
      const e = await verificar(receberAvisos).catch((): Estado => "sem_suporte");
      if (vale) setEstado(e);
    };
    conferir();
    // A permissão pode mudar nas configurações do navegador, com a página aberta.
    window.addEventListener("focus", conferir);
    return () => { vale = false; window.removeEventListener("focus", conferir); };
  }, [receberAvisos]);

  // Reenvia a inscrição ao abrir: o servidor pode ter descartado, ou outra conta usava este navegador.
  useEffect(() => {
    if (estado !== "ligado") return;
    inscricaoAtual().then((i) => i && api("avisos/inscricao", i.toJSON())).catch(() => {});
  }, [estado]);

  async function ligar() {
    const permissao = await Notification.requestPermission();
    if (permissao === "denied") return setEstado("bloqueado");
    if (permissao !== "granted") return setErro("Para receber os avisos, toque em Permitir quando o navegador perguntar.");
    const { pushManager } = await obterRegistro();
    // Uma inscrição antiga pode ter sido feita com outra chave. Começar do zero evita esse erro.
    await (await pushManager.getSubscription())?.unsubscribe();
    const i = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(CHAVE!) });
    try {
      await api("avisos/inscricao", i.toJSON());
      if (!receberAvisos) await api(`familias/${familiaId}`, { receberAvisos: true }, "PATCH");
    } catch (e) {
      await desinscreverAparelho().catch(() => {});
      throw e;
    }
    setEstado("ligado");
    aoMudar(true);
  }

  async function desligar() {
    await api(`familias/${familiaId}`, { receberAvisos: false }, "PATCH");
    setEstado("desligado");
    aoMudar(false);
    await desinscreverAparelho().catch(() => {});
  }

  async function alternar() {
    if (ocupado) return;
    setErro("");
    setOcupado(true);
    try {
      await (estado === "ligado" ? desligar() : ligar());
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não deu para ligar os avisos agora. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  const ligado = estado === "ligado";
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-2xl">Avisos de dose não marcada</h2>
      <p className="mt-2 max-w-prose text-suave">
        Se uma dose passar do prazo sem ser marcada, você recebe um aviso. Ele não mostra o nome do remédio nem da pessoa, porque pode aparecer com a tela bloqueada.
      </p>
      <p role="status" className="mt-4 max-w-prose font-bold">{estado === "verificando" ? "Verificando este aparelho" : EXPLICA[estado]}</p>
      {(ligado || estado === "desligado") && (
        <>
          {/* aria-disabled em vez de disabled: o foco do teclado não se perde enquanto espera. */}
          <Botao variante={ligado ? "secundario" : "principal"} onClick={alternar} aria-disabled={ocupado} aria-describedby={ligado ? `${id}-d` : undefined} className="mt-4 aria-disabled:opacity-50">
            {ligado ? <BellOff aria-hidden size={20} /> : <Bell aria-hidden size={20} />}
            {ocupado ? "Aguarde" : ligado ? "Desligar avisos" : "Ligar avisos"}
          </Botao>
          {ligado && <p id={`${id}-d`} className="mt-2 text-base text-suave">Desligar vale para todos os seus aparelhos nesta família.</p>}
        </>
      )}
      {erro && <p role="alert" className="mt-3 max-w-prose font-bold text-alerta">{erro}</p>}
    </section>
  );
}
