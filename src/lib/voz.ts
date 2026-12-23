let audio: HTMLAudioElement | null = null;

export function calar() {
  audio?.pause();
  audio = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
}
const vozPt = () => {
  const vozes = speechSynthesis.getVoices();
  return vozes.find((v) => /^pt[-_]br/i.test(v.lang)) ?? vozes.find((v) => /^pt/i.test(v.lang));
};
export const temVozPt = () => typeof window !== "undefined" && "speechSynthesis" in window && !!vozPt();

/** Toca a voz gravada pela família. Sem gravação, usa a voz do aparelho. */
export function falar(texto: string, gravacao?: Blob) {
  calar();
  if (gravacao) {
    const url = URL.createObjectURL(gravacao);
    audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    audio.play().catch(() => URL.revokeObjectURL(url));
    return;
  }
  if (!("speechSynthesis" in window)) return;
  const fala = new SpeechSynthesisUtterance(texto);
  fala.lang = "pt-BR";
  fala.rate = 0.85;
  const voz = vozPt();
  if (voz) fala.voice = voz;
  speechSynthesis.speak(fala);
}
