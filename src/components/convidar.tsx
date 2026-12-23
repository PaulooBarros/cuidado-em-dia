"use client";
import { Check, Copy } from "lucide-react";
import QRCode from "qrcode";
import { useState } from "react";
import { api, ErroApi } from "@/lib/api";
import { PAPEL_EXPLICA, PAPEL_NOME } from "@/lib/protocolo";
import { Botao, Janela } from "./ui";

type Pronto = { link: string; qr: string; ate: string };
const PAPEIS_CONVITE = ["cuidador", "leitor"] as const;

export function Convidar({ familiaId, tipo, nome, aoFechar }: { familiaId: string; tipo: "membro" | "aparelho"; nome: string; aoFechar: () => void }) {
  const [papel, setPapel] = useState<(typeof PAPEIS_CONVITE)[number]>("cuidador");
  const [pronto, setPronto] = useState<Pronto>();
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState("");
  const aparelho = tipo === "aparelho";
  async function gerar() {
    setErro("");
    try {
      const r = await api<{ codigo: string; expiraEm: string }>("convites", aparelho ? { tipo, familiaId } : { tipo, familiaId, papel });
      const link = `${location.origin}/${aparelho ? "parear" : "convite"}#${r.codigo}`;
      setPronto({ link, qr: await QRCode.toDataURL(link, { width: 480, margin: 2, errorCorrectionLevel: "M" }), ate: new Date(r.expiraEm).toLocaleString("pt-BR", aparelho ? { timeStyle: "short" } : { dateStyle: "short", timeStyle: "short" }) });
    } catch (e) { setErro(e instanceof ErroApi ? e.message : "Algo deu errado. Tente de novo."); }
  }
  return (
    <Janela aberta aoMudar={(v) => !v && aoFechar()} titulo={aparelho ? `Conectar o celular de ${nome}` : "Convidar para a família"}
      descricao={aparelho ? "Pegue o celular da pessoa e aponte a câmera para o código. Não precisa de e-mail nem senha." : "Quem receber cria a própria conta. Mande o link só para essa pessoa."}>
      {!pronto ? <div className="grid gap-6">
        {!aparelho && <fieldset className="grid gap-2"><legend className="mb-2 font-bold">O que essa pessoa pode fazer</legend>{PAPEIS_CONVITE.map((p) => (
          <label key={p} className="flex items-start gap-3 rounded-controle border border-campo p-4 has-checked:border-tinta has-checked:bg-fundo"><input type="radio" name="papel" checked={papel === p} onChange={() => setPapel(p)} className="mt-0.5 size-5 shrink-0 accent-tinta" /><span><strong>{PAPEL_NOME[p]}</strong><br /><span className="text-base text-suave">{PAPEL_EXPLICA[p]}</span></span></label>))}</fieldset>}
        {erro && <p role="alert" className="font-bold text-alerta">{erro}</p>}
        <Botao onClick={gerar}>{aparelho ? "Gerar código" : "Criar convite"}</Botao>
      </div> : <div className="grid justify-items-center gap-5 text-center" role="status">
        {/* eslint-disable-next-line @next/next/no-img-element -- imagem gerada aqui, em data URI */}
        <img src={pronto.qr} alt="Código QR do convite" className="size-60 rounded-controle border border-linha" />
        <p>Vale uma vez, até {pronto.ate}.</p>
        <Botao variante="secundario" onClick={async () => { try { await navigator.clipboard.writeText(pronto.link); setCopiado(true); } catch { setErro("Não foi possível copiar. Selecione o link abaixo."); } }}>{copiado ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}{copiado ? "Link copiado" : "Copiar link"}</Botao>
        {erro && <p role="alert" className="font-bold text-alerta">{erro}</p>}
        <p data-testid="link-convite" className="select-all break-all text-sm text-suave">{pronto.link}</p>
      </div>}
    </Janela>
  );
}
