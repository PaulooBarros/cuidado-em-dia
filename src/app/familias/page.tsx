"use client";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Consentimento } from "@/components/consentimento";
import { ContaAjustes } from "@/components/conta-ajustes";
import { Moldura } from "@/components/moldura";
import { Botao, Carregando } from "@/components/ui";
import { api, ErroApi } from "@/lib/api";
import { useDados } from "@/lib/ganchos";
import { PAPEL_NOME, type Papel } from "@/lib/protocolo";
import { conectarNova, entrarNaFamilia } from "@/lib/sincronia";

type Familia = { familiaId: string; nome: string; papel: Papel };

/** Depois de entrar: escolher uma família existente ou enviar a deste aparelho. */
export default function Familias() {
  const rota = useRouter();
  const dados = useDados();
  const [familias, setFamilias] = useState<Familia[]>();
  const [erro, setErro] = useState("");
  const [aceito, setAceito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    api<{ familias: Familia[] }>("familias").then((r) => setFamilias(r.familias))
      .catch((e: ErroApi) => (e.status === 401 ? rota.replace("/entrar") : setErro(e.message)));
  }, [rota]);
  async function fazer(fn: () => Promise<void>) {
    setErro(""); setOcupado(true);
    try { await fn(); rota.push("/painel/familia"); } catch (e) { setErro(e instanceof ErroApi ? e.message : "Algo deu errado. Tente de novo."); setOcupado(false); }
  }
  const pessoa = dados?.pessoa, solto = pessoa && !dados.conexao;
  if (erro && !familias) return <Moldura titulo="Suas famílias"><p role="alert" className="mb-5 font-bold text-alerta">{erro}</p><Botao onClick={() => location.reload()}>Tentar de novo</Botao></Moldura>;
  if (!familias || !dados) return <Moldura titulo="Suas famílias"><Carregando /></Moldura>;
  return (
    <Moldura titulo={familias.length ? "Qual família você quer abrir?" : solto ? `Conectar o cuidado de ${pessoa.nome}` : "Você ainda não tem uma família"}>
      <div className="grid gap-8">
        {familias.length > 0 && <div>
          {solto && !pessoa.exemplo && <p className="mb-4 rounded-controle bg-alerta-fundo p-4">Abrir uma destas famílias <strong>substitui o cadastro de {pessoa.nome}</strong> que está só neste aparelho.</p>}
          <ul className="border-b border-linha">{familias.map((f) => <li key={f.familiaId} className="border-t border-linha"><button type="button" disabled={ocupado} onClick={() => fazer(() => entrarNaFamilia({ familiaId: f.familiaId, modo: "membro", papel: f.papel }))} className="flex min-h-20 w-full items-center justify-between gap-4 text-left"><span><strong className="text-xl">{f.nome}</strong><br /><span className="text-base text-suave">{PAPEL_NOME[f.papel]}</span></span><ArrowRight aria-hidden /></button></li>)}</ul></div>}
        {solto ? <section className="grid gap-5">
          {familias.length > 0 && <h2 className="text-2xl">Ou conectar o cuidado de {pessoa.nome}</h2>}
          <p>Os remédios, o diário, as fotos e as gravações deste aparelho passam a ficar também no servidor. Só quem você convidar vê.</p>
          <Consentimento marcado={aceito} aoMudar={setAceito}>Concordo em guardar esses dados de saúde no servidor e tenho autorização de {pessoa.nome} ou de quem responde por essa pessoa.</Consentimento>
          <Botao className="justify-self-start" disabled={!aceito || ocupado} onClick={() => fazer(async () => {
            const r = await api<{ familiaId: string }>("familias", { consentimento: true, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone });
            await conectarNova(r.familiaId);
          })}>{ocupado ? "Conectando..." : "Conectar"}</Botao></section>
          : !familias.length && <div className="grid justify-items-start gap-5"><p>Comece pelo cadastro de quem você cuida, ou peça um convite a quem já usa.</p><Botao onClick={() => rota.push("/comecar")}>Fazer o cadastro</Botao></div>}
        {erro && <p role="alert" className="font-bold text-alerta">{erro}</p>}
      </div>
      <ContaAjustes />
    </Moldura>
  );
}
