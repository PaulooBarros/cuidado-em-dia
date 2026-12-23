"use client";
import { Mic, Play, Square, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { falar } from "@/lib/voz";
import { Botao } from "./ui";

const LIMITE_S = 20;

export function Gravador({ valor, aoMudar }: { valor?: Blob; aoMudar: (b?: Blob) => void }) {
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState("");
  const gravador = useRef<MediaRecorder | null>(null);
  const ativo = useRef(true);
  useEffect(() => {
    ativo.current = true;
    return () => { ativo.current = false; if (gravador.current?.state === "recording") gravador.current.stop(); };
  }, []);

  async function gravar() {
    setErro("");
    try {
      const fluxo = await navigator.mediaDevices.getUserMedia({ audio: true });
      const parar = () => fluxo.getTracks().forEach((t) => t.stop());
      if (!ativo.current) return parar();
      const g = new MediaRecorder(fluxo);
      const partes: Blob[] = [];
      const limite = setTimeout(() => g.state === "recording" && g.stop(), LIMITE_S * 1000);
      g.ondataavailable = (e) => partes.push(e.data);
      g.onstop = () => {
        clearTimeout(limite); parar();
        if (!ativo.current) return;
        setGravando(false); aoMudar(new Blob(partes, { type: g.mimeType }));
      };
      gravador.current = g; g.start(); setGravando(true);
    } catch {
      setErro("Não foi possível usar o microfone. Libere o acesso no navegador e tente de novo.");
    }
  }
  return (
    <div role="group" aria-labelledby="rotulo-voz">
      <p id="rotulo-voz" className="font-bold">Sua voz (opcional)</p>
      <p className="mb-2 text-base text-suave">Explique o remédio do seu jeito. A pessoa ouve você no lugar da voz do aparelho. Até {LIMITE_S} segundos.</p>
      <div className="flex flex-wrap gap-2">
        {gravando
          ? <Botao variante="perigo" onClick={() => gravador.current?.stop()}><Square aria-hidden className="size-5" />Parar gravação</Botao>
          : <Botao variante="secundario" onClick={gravar}><Mic aria-hidden className="size-5" />{valor ? "Gravar de novo" : "Gravar"}</Botao>}
        {valor && !gravando && <>
          <Botao variante="secundario" onClick={() => falar("", valor)}><Play aria-hidden className="size-5" />Ouvir</Botao>
          <Botao variante="discreto" onClick={() => aoMudar(undefined)}><Trash2 aria-hidden className="size-5" />Apagar voz</Botao></>}
      </div>
      <p role="status" className="sr-only">{gravando ? "Gravando" : valor ? "Gravação pronta" : ""}</p>
      {erro && <p role="alert" className="mt-2 font-bold text-alerta">{erro}</p>}
    </div>
  );
}
