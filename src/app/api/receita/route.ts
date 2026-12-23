import { z } from "zod";
import { TIPOS_IMAGEM, tipoDaImagem } from "@/lib/receita";
import { exigirPapel, Recusa } from "@/server/acesso";
import { lerReceita, leituraDisponivel, reservarLeitura } from "@/server/receita";
import { corpo, rota } from "@/server/rota";

/** Duas tentativas de 140 segundos, com folga. */
export const maxDuration = 300;

const pedido = z.object({
  familiaId: z.uuid(),
  imagem: z.object({ tipo: z.enum(TIPOS_IMAGEM), base64: z.string().min(1).max(4_200_000).regex(/^[A-Za-z0-9+/]+={0,2}$/) }),
  consentimento: z.literal(true),
});

/** A foto passa só pela memória: não vai para o banco, para o disco nem para o log. Nada é cadastrado aqui. */
export const POST = rota(async (req) => {
  const { familiaId, imagem } = await corpo(req, pedido);
  const a = await exigirPapel(req, familiaId, ["dono", "cuidador"]);
  if (tipoDaImagem(Buffer.from(imagem.base64.slice(0, 24), "base64")) !== imagem.tipo) throw new Recusa(415, "Este arquivo não parece uma foto. Use JPEG, PNG ou WebP.");
  if (!leituraDisponivel()) throw new Recusa(503, "A leitura por foto ainda não está ligada neste app. Cadastre o remédio à mão.");
  await reservarLeitura(a.sub);
  return lerReceita(imagem, req.signal);
});
