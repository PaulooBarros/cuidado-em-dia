"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Consentimento } from "@/components/consentimento";
import { FormConta } from "@/components/form-conta";
import { Moldura } from "@/components/moldura";
import { Botao, Carregando } from "@/components/ui";
import { api, ErroApi } from "@/lib/api";
import { conta } from "@/lib/conta";
import { esquecerCodigo, useCodigo } from "@/lib/convite";
import { useDados } from "@/lib/ganchos";
import type { Papel } from "@/lib/protocolo";
import { entrarNaFamilia } from "@/lib/sincronia";

export default function Convite() {
  const rota = useRouter();
  const codigo = useCodigo();
  const dados = useDados();
  const { data: sessao, isPending, refetch } = conta.useSession();
  const [aceito, setAceito] = useState(false);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  if (codigo === null || isPending || !dados) return <Moldura titulo="Convite"><Carregando /></Moldura>;
  if (!codigo) return <Moldura titulo="Convite incompleto" texto="Abra de novo o link que você recebeu, ou peça outro." />;
  if (!sessao) return <Moldura titulo="Você foi convidado para cuidar junto" texto="Crie sua conta para entrar na família."><FormConta inicio="criar" aoEntrar={() => void refetch()} /></Moldura>;
  return (
    <Moldura titulo="Entrar na família" texto={`Você está usando a conta ${sessao.user.email}.`}>
      <div className="grid justify-items-start gap-5">
        {dados.pessoa && !dados.pessoa.exemplo && <p className="rounded-controle bg-alerta-fundo p-4"><strong>O cadastro de {dados.pessoa.nome} vai sair deste aparelho.</strong>{!dados.conexao && " Ele não está salvo em outro lugar."}</p>}
        <Consentimento marcado={aceito} aoMudar={setAceito}>Vou usar os dados de saúde desta família só para ajudar no cuidado.</Consentimento>
        {erro && <p role="alert" className="font-bold text-alerta">{erro}</p>}
        <Botao disabled={!aceito || ocupado} onClick={async () => {
          setOcupado(true); setErro("");
          try {
            const r = await api<{ familiaId: string; papel: Papel }>("convites/aceitar", { codigo, tipo: "membro", consentimento: true });
            esquecerCodigo(); await entrarNaFamilia({ ...r, modo: "membro" }); rota.replace("/painel");
          } catch (e) { setErro(e instanceof ErroApi ? e.message : "Algo deu errado. Tente de novo."); setOcupado(false); }
        }}>{ocupado ? "Entrando..." : "Entrar na família"}</Botao>
      </div>
    </Moldura>
  );
}
