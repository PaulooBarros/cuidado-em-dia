/* Avisos e uso sem internet. Ao mudar este arquivo ou a lista de páginas, aumente a versão. */
const VERSAO = "v1";
const PREFIXO = "cuidado-";
const PAGINAS = `${PREFIXO}paginas-${VERSAO}`;
const ESTATICOS = `${PREFIXO}estaticos-${VERSAO}`;
const DEV = new URL(self.location.href).searchParams.has("dev");

// As páginas não levam dados pessoais no HTML: os registros ficam no IndexedDB.
const ESSENCIAIS = ["/pessoa", "/painel", "/painel/remedios", "/painel/diario", "/painel/consulta", "/painel/ajustes"];

const podeGuardar = (r) => r.ok && !r.redirected && r.type === "basic";

/** Guarda a página e os arquivos que ela pede. Na primeira visita eles carregam antes de o service worker existir. */
async function prepararPagina(caminho) {
  const r = await fetch(caminho, { cache: "no-cache" });
  if (!podeGuardar(r)) return;
  const html = await r.clone().text();
  const arquivos = [...new Set(html.match(/\/_next\/static\/[^"'\\\s<>)]+/g) ?? [])];
  const cache = await caches.open(ESTATICOS);
  await Promise.all(arquivos.map(async (a) => { if (!(await cache.match(a))) await cache.add(a); }));
  await (await caches.open(PAGINAS)).put(caminho, r);
}

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    if (!DEV) await Promise.allSettled(ESSENCIAIS.map(prepararPagina));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const atuais = DEV ? [] : [PAGINAS, ESTATICOS];
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((n) => n.startsWith(PREFIXO) && !atuais.includes(n)).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

const SEM_CONEXAO = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Sem conexão</title><body style="font:1.25rem/1.5 system-ui;margin:0;padding:2rem;background:#faf7f7;color:#26141f">
<h1>Sem conexão</h1><p>Esta página ainda não foi guardada neste aparelho. Verifique a internet e tente de novo.</p>
<p><a href="/painel" style="color:inherit">Abrir o painel</a></p></body></html>`;

async function pagina(e, url) {
  try {
    const r = await fetch(e.request);
    // Endereço com parâmetros pode levar código de convite: não fica guardado.
    if (podeGuardar(r) && !url.search) {
      const copia = r.clone();
      e.waitUntil(caches.open(PAGINAS).then((c) => c.put(url.pathname, copia)).catch(() => {}));
    }
    return r;
  } catch {
    const c = await caches.open(PAGINAS);
    return (await c.match(url.pathname))
      ?? new Response(SEM_CONEXAO, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

async function estatico(e) {
  const c = await caches.open(ESTATICOS);
  const guardado = await c.match(e.request);
  if (guardado) return guardado;
  const r = await fetch(e.request);
  if (podeGuardar(r) && r.status === 200) {
    const copia = r.clone();
    e.waitUntil(c.put(e.request, copia).catch(() => {}));
  }
  return r;
}

if (!DEV) {
  self.addEventListener("fetch", (e) => {
    const url = new URL(e.request.url);
    if (e.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
    if (e.request.mode === "navigate") e.respondWith(pagina(e, url));
    else if (url.pathname.startsWith("/_next/static/")) e.respondWith(estatico(e));
  });
}

self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data?.json() ?? {}; } catch { /* usa o texto padrão */ }
  // O navegador exige mostrar algo a cada push, mesmo que a mensagem venha vazia.
  e.waitUntil(self.registration.showNotification(m.titulo ?? "Uma dose não foi marcada", {
    body: m.corpo ?? "Abra o painel para ver. Pergunte antes de dar outra dose.",
    tag: m.etiqueta ?? "dose", icon: "/icon.svg", lang: "pt-BR",
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const painel = janelas.find((j) => /^\/painel(\/|$)/.test(new URL(j.url).pathname));
    return painel ? painel.focus() : self.clients.openWindow("/painel");
  })());
});
