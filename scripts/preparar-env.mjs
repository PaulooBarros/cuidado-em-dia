// Cria o .env.local para o Supabase local. Não altera um arquivo que já existe e não mostra segredos.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { SignJWT } from "jose";

if (existsSync(".env.local")) { console.log(".env.local já existe. Nada mudou."); process.exit(); }
const jwt = execFileSync("docker", ["exec", "supabase_realtime_cuidado-em-dia", "printenv", "API_JWT_SECRET"], { encoding: "utf8" }).trim();
const anonima = await new SignJWT({ role: "anon" }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setExpirationTime("10y").sign(new TextEncoder().encode(jwt));
const segredo = () => randomBytes(32).toString("base64url");
const env = {
  DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:55422/postgres",
  BETTER_AUTH_SECRET: segredo(), BETTER_AUTH_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:55421", NEXT_PUBLIC_SUPABASE_ANON_KEY: anonima, SUPABASE_JWT_SECRET: jwt,
  CRON_SECRET: segredo(),
};
writeFileSync(".env.local", Object.entries(env).map(([k, v]) => `${k}=${v}\n`).join(""), { mode: 0o600 });
console.log(".env.local criado.");
