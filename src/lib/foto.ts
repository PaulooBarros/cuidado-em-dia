/** Reduz a foto antes de guardar. Redesenhar também descarta a localização embutida pela câmera. */
export async function reduzirFoto(arquivo: File, lado = 800): Promise<Blob> {
  const img = await createImageBitmap(arquivo);
  const corte = Math.min(img.width, img.height);
  const tela = document.createElement("canvas");
  tela.width = tela.height = Math.min(lado, corte);
  tela.getContext("2d")!.drawImage(img, (img.width - corte) / 2, (img.height - corte) / 2, corte, corte, 0, 0, tela.width, tela.height);
  img.close();
  return new Promise((ok, falha) => tela.toBlob((b) => (b ? ok(b) : falha(new Error("foto"))), "image/jpeg", 0.85));
}
