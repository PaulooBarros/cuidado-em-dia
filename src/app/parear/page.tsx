"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Moldura } from "@/components/moldura";
import { Botao, Carregando } from "@/components/ui";
import { api, ErroApi } from "@/lib/api";
import { esquecerCodigo, useCodigo } from "@/lib/convite";
import { useDados } from "@/lib/ganchos";
import { entrarNaFamilia } from "@/lib/sincronia";

/** Quem conecta é a família, com o celular da pessoa na mão. Depois disso, ela só vê a tela dela. */
export default function Parear() {
  const rota = useRouter();
  const codigo = useCodigo();
  const dados = useDados();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  if (codigo === null || !dados) return <Moldura titulo="Conectar celular"><Carregando /></Moldura>;
  if (!codigo) return <Moldura titulo="Código incompleto" texto="No seu celular, abra Família e gere outro código." />;
  return (
    <Moldura titulo="Este é o celular de quem toma os remédios?" texto="Ele vai abrir direto na tela dos remédios, sem pedir e-mail nem senha. O diário e as perguntas da família não aparecem aqui.">
      <div className="grid justify-items-start gap-5">
        {dados.pessoa && !dados.pessoa.exemplo && <p className="rounded-controle bg-alerta-fundo p-4"><strong>O cadastro de {dados.pessoa.nome} vai sair deste aparelho.</strong>{!dados.conexao && " Ele não está salvo em outro lugar."}</p>}
        {erro && <p role="alert" className="font-bold text-alerta">{erro}</p>}
        <Botao disabled={ocupado} onClick={async () => {
          setOcupado(true); setErro("");
          try {
            const r = await api<{ familiaId: string }>("convites/aceitar", { codigo, tipo: "aparelho", consentimento: true });
            esquecerCodigo(); await entrarNaFamilia({ ...r, modo: "aparelho", papel: null }); rota.replace("/pessoa");
          } catch (e) { setErro(e instanceof ErroApi ? e.message : "Algo deu errado. Tente de novo."); setOcupado(false); }
        }}>{ocupado ? "Conectando..." : "Sim, conectar"}</Botao>
      </div>
    </Moldura>
  );
}
