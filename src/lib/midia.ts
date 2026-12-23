import type { Remedio } from "./tipos";

type Midia = { tipo: string; base64: string };
async function paraTexto(b: Blob): Promise<Midia> {
  const url = await new Promise<string>((ok, falha) => {
    const l = new FileReader();
    l.onload = () => ok(l.result as string);
    l.onerror = () => falha(l.error);
    l.readAsDataURL(b);
  });
  return { tipo: b.type, base64: url.slice(url.indexOf(",") + 1) };
}
function paraBlob({ tipo, base64 }: Midia): Blob {
  const cru = atob(base64);
  return new Blob([Uint8Array.from(cru, (c) => c.charCodeAt(0))], { type: tipo });
}
/** Foto e voz são Blob no aparelho e texto no caminho até o servidor. */
export const empacotar = async (r: Remedio) => ({ ...r, foto: r.foto && (await paraTexto(r.foto)), audio: r.audio && (await paraTexto(r.audio)) });
export const desempacotar = (r: Omit<Remedio, "foto" | "audio"> & { foto?: Midia; audio?: Midia }): Remedio => ({
  ...r, foto: r.foto && paraBlob(r.foto), audio: r.audio && paraBlob(r.audio),
});
