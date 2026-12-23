"use client";
import clsx from "clsx";
import { Camera, LoaderCircle, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, ErroApi } from "@/lib/api";
import { useUrlDoBlob } from "@/lib/ganchos";
import { paraRascunho, type CampoRascunho, type LeituraReceita, type Rascunho } from "@/lib/receita";
import { UNIDADE_ROTULO } from "@/lib/textos";
import { Consentimento } from "./consentimento";
import { Botao } from "./ui";

const CAMPOS: [CampoRascunho, string][] = [["nome", "Nome"], ["dose", "Dose"], ["quantidade", "Quantidade por vez"], ["unidade", "Tipo"], ["horarios", "Horários"]];
const mostrar = ({ nome, dose, quantidade, unidade, horarios }: Rascunho["valores"]): Record<CampoRascunho, string> => ({
  nome, dose, quantidade: quantidade?.toLocaleString("pt-BR") ?? "", unidade: unidade ? UNIDADE_ROTULO[unidade] : "", horarios: new Intl.ListFormat("pt-BR").format(horarios),
});

/** Mantém a folha inteira, sem cortar. Redesenhar também descarta a localização embutida pela câmera. */
async function prepararFoto(arquivo: File, maior = 1600): Promise<Blob> {
  const img = await createImageBitmap(arquivo);
  const escala = Math.min(1, maior / Math.max(img.width, img.height));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(img.width * escala));
  tela.height = Math.max(1, Math.round(img.height * escala));
  const c = tela.getContext("2d")!;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, tela.width, tela.height);
  c.drawImage(img, 0, 0, tela.width, tela.height);
  img.close();
  return new Promise((ok, falha) => tela.toBlob((b) => (b ? ok(b) : falha(new Error("foto"))), "image/jpeg", 0.9));
}
const emBase64 = (b: Blob) => new Promise<string>((ok, falha) => {
  const l = new FileReader();
  l.onload = () => ok((l.result as string).split(",")[1]);
  l.onerror = () => falha(l.error);
  l.readAsDataURL(b);
});

type Estado = { fase: "inicio" | "lendo" } | { fase: "erro"; mensagem: string; repetir: boolean } | { fase: "pronto"; leitura: LeituraReceita };

/** Só monta rascunhos. Quem cadastra é a pessoa, no formulário, depois de conferir. */
export function LerReceita({ familiaId, aoEscolher }: {
  familiaId: string;
  /** O segundo argumento serve para manter a receita à vista ao lado do formulário. */
  aoEscolher: (rascunho: Rascunho, origem: { textoOriginal: string; foto: Blob }) => void;
}) {
  const [foto, setFoto] = useState<Blob>();
  const [aceito, setAceito] = useState(false);
  const [ampliada, setAmpliada] = useState(false);
  const [estado, setEstado] = useState<Estado>({ fase: "inicio" });
  const url = useUrlDoBlob(foto);
  const titulo = useRef<HTMLHeadingElement>(null);
  const lendo = estado.fase === "lendo";
  useEffect(() => { if (estado.fase === "pronto") titulo.current?.focus(); }, [estado]);

  async function escolher(arquivo?: File) {
    if (!arquivo) return;
    try { setFoto(await prepararFoto(arquivo)); setEstado({ fase: "inicio" }); setAmpliada(false); }
    catch { setEstado({ fase: "erro", mensagem: "Não foi possível abrir essa foto. Tente outra imagem.", repetir: false }); }
  }
  async function ler() {
    if (!foto || !aceito || lendo) return;
    setEstado({ fase: "lendo" });
    try {
      const leitura = await api<LeituraReceita>("receita", { familiaId, imagem: { tipo: "image/jpeg", base64: await emBase64(foto) }, consentimento: true });
      setEstado({ fase: "pronto", leitura });
    } catch (e) {
      const status = e instanceof ErroApi ? e.status : -1;
      setEstado({ fase: "erro", mensagem: e instanceof ErroApi ? e.message : "Algo deu errado. Tente de novo.", repetir: ![401, 403, 413, 415, 429, 503].includes(status) });
    }
  }

  const remedios = estado.fase === "pronto" ? estado.leitura.remedios : [];
  const avisos = estado.fase === "pronto" ? estado.leitura.avisos : null;
  return (
    <div className="grid gap-6">
      {estado.fase !== "pronto" && <p className="max-w-prose text-suave">Fotografe a receita inteira, de perto e com boa luz. Antes, cubra com um papel os nomes e os números de documentos.</p>}

      {url && <figure className={clsx("grid gap-2", !ampliada && "sticky top-0 z-10 border-b border-linha bg-white pb-3")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a foto é um blob local, não passa pelo otimizador */}
        <img src={url} alt="Foto da receita que você escolheu" className={clsx("w-full rounded-controle bg-fundo object-contain", !ampliada && "max-h-[28dvh]")} />
        <figcaption className="flex flex-wrap items-center justify-between gap-x-4 text-base text-suave">Compare sempre com a receita.
          <Botao variante="discreto" aria-pressed={ampliada} onClick={() => setAmpliada(!ampliada)}>Ampliar foto</Botao></figcaption>
      </figure>}

      <label className={clsx("inline-flex min-h-12 items-center justify-center gap-2 justify-self-start rounded-controle bg-white px-5 font-bold ring-1 ring-inset ring-campo focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-foco hover:bg-fundo", lendo && "opacity-50")}>
        <Camera aria-hidden className="size-5" />{foto ? "Escolher outra foto" : "Escolher foto da receita"}
        <input type="file" accept="image/*" disabled={lendo} className="sr-only" onChange={(e) => { const arquivo = e.target.files?.[0]; e.target.value = ""; void escolher(arquivo); }} />
      </label>

      {foto && (estado.fase === "inicio" || estado.fase === "erro") && <>
        <Consentimento marcado={aceito} aoMudar={setAceito}>Aceito enviar esta foto ao serviço de inteligência artificial da Anthropic, só para ler os remédios. Este app não guarda a foto. A Anthropic pode retê-la por um tempo, conforme as regras dela.</Consentimento>
        {!(estado.fase === "erro" && !estado.repetir) && <Botao disabled={!aceito} onClick={() => void ler()}>{estado.fase === "erro" ? "Tentar de novo" : "Ler a receita"}</Botao>}
      </>}

      <p role="status" className={clsx("flex items-center gap-3", !lendo && "sr-only")}>
        {lendo && <><LoaderCircle aria-hidden className="size-6 shrink-0 motion-safe:animate-spin" />Lendo a receita. Pode levar alguns minutos. Não feche esta tela.</>}
        {estado.fase === "pronto" && "Leitura terminada."}
      </p>
      {estado.fase === "erro" && <p role="alert" className="flex items-start gap-2 font-bold text-alerta"><TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />{estado.mensagem}</p>}

      {estado.fase === "pronto" && <section aria-labelledby="leitura-titulo" className="grid gap-4">
        <h3 id="leitura-titulo" ref={titulo} tabIndex={-1} className="scroll-mt-[45dvh] text-xl">
          {remedios.length === 0 ? "Nenhum remédio encontrado" : remedios.length === 1 ? "1 remédio encontrado" : `${remedios.length} remédios encontrados`}
        </h3>
        <p className="max-w-prose text-suave">{remedios.length ? "Nada foi cadastrado ainda. A leitura pode errar, mesmo no que parece certo. Compare cada item com a receita e veja se não falta nenhum remédio." : "Tente uma foto mais nítida ou cadastre à mão."}</p>
        {avisos && <p className="flex items-start gap-2 rounded-controle bg-alerta-fundo p-4"><TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-alerta" /><span><strong>Aviso da leitura:</strong> {avisos}</span></p>}
        {foto && <ol className="border-b border-linha">{remedios.map((item, i) => {
          const rascunho = paraRascunho(item);
          const texto = mostrar(rascunho.valores);
          return (
            <li key={i} className="grid gap-4 border-t border-linha py-6">
              <h4 className="text-lg font-bold">{i + 1}. {texto.nome || "Remédio sem nome lido"}</h4>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><p className="text-base font-bold">Na receita</p><blockquote className="mt-1 whitespace-pre-wrap break-words">{item.textoOriginal || "Nada legível"}</blockquote>
                  {item.observacoes && <p className="mt-3 text-base text-suave"><strong>Observações:</strong> {item.observacoes}</p>}</div>
                <div><p className="text-base font-bold">O que entendemos</p>
                  <dl className="mt-1 grid gap-3">{CAMPOS.map(([campo, rotulo]) => (
                    <div key={campo} className={clsx(rascunho.conferir[campo] && "rounded-controle bg-alerta-fundo p-3")}>
                      <dt className="text-base text-suave">{rotulo}</dt>
                      <dd>{texto[campo] || "Em branco"}
                        {rascunho.conferir[campo] && <span className="mt-1 flex items-start gap-1.5 text-base text-alerta"><TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" /><span><strong>Conferir:</strong> {rascunho.conferir[campo]}</span></span>}</dd>
                    </div>))}</dl></div>
              </div>
              <Botao aria-label={`Conferir e cadastrar ${texto.nome || `remédio ${i + 1}`}`} onClick={() => aoEscolher(rascunho, { textoOriginal: item.textoOriginal, foto })}>Conferir e cadastrar</Botao>
            </li>);
        })}</ol>}
      </section>}
    </div>
  );
}
