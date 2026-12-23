// Cria as chaves dos avisos no .env.local, se faltarem. Uso: node scripts/gerar-vapid.mjs
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { generateVAPIDKeys } from "web-push";

const arquivo = new URL("../.env.local", import.meta.url);
const atual = existsSync(arquivo) ? readFileSync(arquivo, "utf8") : "";
const tem = (nome) => new RegExp(`^${nome}=.+`, "m").test(atual);
const novas = [];

const par = ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY"];
if (par.filter(tem).length === 1) {
  console.error("O .env.local tem só uma das duas chaves VAPID. Apague a que sobrou e rode de novo.");
  process.exit(1);
}
if (!par.some(tem)) {
  const { publicKey, privateKey } = generateVAPIDKeys();
  novas.push(["NEXT_PUBLIC_VAPID_PUBLIC_KEY", publicKey], ["VAPID_PRIVATE_KEY", privateKey]);
}
if (!tem("VAPID_SUBJECT")) novas.push(["VAPID_SUBJECT", "mailto:contato@example.com"]);

if (novas.length) {
  const quebra = atual && !atual.endsWith("\n") ? "\n" : "";
  appendFileSync(arquivo, quebra + novas.map(([n, v]) => `${n}=${v}\n`).join(""), { mode: 0o600 });
}
console.log(novas.length ? `Adicionado ao .env.local: ${novas.map(([n]) => n).join(", ")}` : "Nada a fazer: as chaves já existem.");
