"use client";
import { useRouter } from "next/navigation";
import { FormConta } from "@/components/form-conta";
import { Moldura } from "@/components/moldura";

export default function Entrar() {
  const rota = useRouter();
  return <Moldura titulo="Sua conta" texto="Com a conta, a família acompanha junto, cada um no seu celular."><FormConta aoEntrar={() => rota.push("/familias")} /></Moldura>;
}
