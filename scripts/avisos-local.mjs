// Faz o papel do agendador no computador. Uso: node --env-file=.env.local scripts/avisos-local.mjs
const segredo = process.env.CRON_SECRET;
if (!segredo) {
  console.error("Falta CRON_SECRET. Rode com --env-file=.env.local.");
  process.exit(1);
}
const url = `http://localhost:${process.env.PORT ?? 3000}/api/tarefas/avisos`;

for (;;) {
  const hora = new Date().toLocaleTimeString("pt-BR");
  try {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${segredo}` }, signal: AbortSignal.timeout(55_000) });
    console.log(hora, r.status, await r.text());
  } catch (e) {
    console.log(hora, "sem resposta:", e.message);
  }
  await new Promise((ok) => setTimeout(ok, 60_000));
}
