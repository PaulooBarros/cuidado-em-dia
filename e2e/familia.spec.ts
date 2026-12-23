import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";

/** Precisa do Supabase local. Cada teste cria e apaga a própria conta. */
const SENHA = "senha de teste 123";
const email = () => `teste-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;

async function conferir(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ; ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
async function criarConta(page: Page, nome: string) {
  await page.getByLabel("Seu nome").fill(nome);
  await page.getByLabel("E-mail").fill(email());
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Criar conta" }).click();
}
async function familiaConectada(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Ver painel de exemplo" }).click();
  await expect(page.getByRole("heading", { name: "Doses de hoje" })).toBeVisible();
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Criar uma conta" }).click();
  await conferir(page);
  await criarConta(page, "Rafael");
  await page.getByRole("checkbox").check();
  await conferir(page);
  await page.getByRole("button", { name: "Conectar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Quem cuida" })).toBeVisible();
}
async function outroAparelho(browser: Browser, link: string) {
  const c = await browser.newContext({ locale: "pt-BR", timezoneId: "America/Maceio", viewport: { width: 360, height: 740 } });
  const p = await c.newPage();
  await p.goto(link);
  return p;
}
async function gerarLink(page: Page, abrir: string, gerar: string) {
  await page.getByRole("button", { name: abrir }).click();
  if (abrir === "Convidar") await page.getByRole("radio", { name: /Só acompanha/ }).check();
  await page.getByRole("button", { name: gerar }).click();
  const link = await page.getByTestId("link-convite").innerText();
  await conferir(page);
  await page.getByRole("button", { name: "Fechar" }).click();
  return link;
}
async function excluirConta(page: Page, ajustes = true) {
  if (ajustes) await page.goto("/painel/ajustes");
  await page.getByRole("button", { name: "Excluir minha conta" }).click();
  await page.getByLabel("Confirme sua senha").fill(SENHA);
  await page.getByRole("button", { name: "Excluir conta" }).click();
  await expect(page).toHaveURL(/\/$/);
}

test("o celular da pessoa marca, inclusive sem internet, e a família vê na hora", async ({ page, browser }) => {
  test.setTimeout(60_000);
  await familiaConectada(page);
  await conferir(page);
  const link = await gerarLink(page, "Conectar celular", "Gerar código");
  const idoso = await outroAparelho(browser, link);
  await conferir(idoso);
  await idoso.getByRole("button", { name: "Sim, conectar" }).click();
  await expect(idoso.getByText("Metformina 850 mg")).toBeVisible();
  await expect(idoso.getByRole("link", { name: /painel/ })).toHaveCount(0);

  await page.goto("/painel");
  await expect(page.getByText("Família conectada, tudo em dia")).toBeVisible();
  await page.waitForTimeout(1500); // tempo do canal abrir
  await idoso.getByRole("button", { name: "Já tomei" }).click();
  await expect(page.getByRole("button", { name: /Desmarcar: Metformina/ }).first()).toBeVisible({ timeout: 4000 });
  await expect(page.getByText(/por Lúcia/).first()).toBeVisible();

  await idoso.context().setOffline(true);
  await idoso.getByRole("button", { name: "Já tomei" }).click();
  await expect(idoso.getByRole("heading", { name: "Já tomou tudo" })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByRole("button", { name: /Marcar como tomada: Sinvastatina/ })).toBeVisible();
  await idoso.context().setOffline(false);
  await expect(page.getByRole("button", { name: /Desmarcar: Sinvastatina/ })).toBeVisible({ timeout: 6000 });

  // O código vale uma vez, e o diário não chega ao celular da pessoa.
  const intruso = await outroAparelho(browser, link);
  await intruso.getByRole("button", { name: "Sim, conectar" }).click();
  await expect(intruso.getByRole("alert").filter({ hasText: "já foi usado" })).toBeVisible();
  const eventos = await idoso.evaluate(() => new Promise<number>((ok) => { const a = indexedDB.open("cuidado-em-dia"); a.onsuccess = () => { const q = a.result.transaction("eventos").objectStore("eventos").count(); q.onsuccess = () => ok(q.result); }; }));
  expect(eventos).toBe(0);

  await page.goto("/painel/familia");
  await page.getByRole("button", { name: "Desconectar" }).click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByText("Nenhum celular conectado")).toBeVisible();
  await idoso.reload();
  await expect(idoso.getByRole("heading", { name: "Este celular foi desconectado" })).toBeVisible();
  await excluirConta(page);
});

test("quem só acompanha vê, mas não altera, e perde o acesso ao ser removido", async ({ page, browser }) => {
  test.setTimeout(60_000);
  await familiaConectada(page);
  const link = await gerarLink(page, "Convidar", "Criar convite");
  const irma = await outroAparelho(browser, link);
  await criarConta(irma, "Marina");
  await irma.getByRole("checkbox").check();
  await conferir(irma);
  await irma.getByRole("button", { name: "Entrar na família" }).click();
  await expect(irma.getByText("Metformina 850 mg").first()).toBeVisible();
  await expect(irma.getByRole("button", { name: /Marcar/ })).toHaveCount(0);

  // Mesmo forçando o pedido, o servidor recusa.
  const r = await irma.evaluate(async () => {
    const c = await new Promise<{ familiaId: string }>((ok) => { const a = indexedDB.open("cuidado-em-dia"); a.onsuccess = () => { const q = a.result.transaction("conexao").objectStore("conexao").get("atual"); q.onsuccess = () => ok(q.result); }; });
    const pedir = (url: string, corpo: object, method = "POST") => fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const sync = await (await pedir("/api/sync", { familiaId: c.familiaId, modo: "membro", cursor: 0, mudancas: [{ tabela: "perguntas", id: "x", dados: { id: "x", texto: "forçado", criadaEm: "2026-01-01T00:00" }, alteradoEm: new Date().toISOString() }] })).json();
    return { recusadas: sync.recusadas, convite: (await pedir("/api/convites", { tipo: "aparelho", familiaId: c.familiaId })).status, alheia: (await pedir("/api/sync", { familiaId: crypto.randomUUID(), modo: "membro", cursor: 0, mudancas: [] })).status };
  });
  expect(r).toEqual({ recusadas: 1, convite: 403, alheia: 403 });

  await page.goto("/painel/familia");
  await conferir(page);
  await page.getByLabel("Papel de Marina").selectOption("cuidador");
  await expect(page.getByText("Papel alterado")).toBeVisible();
  await irma.reload();
  await expect(irma.getByRole("button", { name: /Marcar como tomada/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "Remover Marina" }).click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByLabel("Papel de Marina")).toHaveCount(0);
  await irma.reload();
  await expect(irma.getByText("não está mais na família")).toBeVisible();
  await irma.goto("/familias"); // sem família, ainda dá para excluir a conta
  await excluirConta(irma, false);
  await excluirConta(page);
});

test("a leitura da receita só preenche o que está claro e nada é salvo sem conferir", async ({ page }) => {
  // A resposta da IA é simulada: o teste cobre a conferência, não a precisão da leitura.
  await page.route("**/api/receita", (r) => r.fulfill({ json: { avisos: null, remedios: [{
    textoOriginal: "Losartana 50 mg, tomar 1 comprimido de 12 em 12 horas", legivel: true, nome: { valor: "Losartana", confianca: "claro" }, dose: { valor: "50 mg", confianca: "duvidoso" },
    quantidade: { valor: 1, confianca: "claro" }, unidade: { valor: "comprimido", confianca: "claro" }, uso: "todo_dia", horarios: { valor: ["08:00", "20:00"], confianca: "claro" }, origemHorarios: "calculados", observacoes: null }] } }));
  await familiaConectada(page);
  await page.goto("/painel/remedios");
  await page.getByRole("button", { name: "Ler receita" }).click();
  const png = await page.screenshot();
  await page.getByLabel("Escolher foto da receita").setInputFiles({ name: "receita.png", mimeType: "image/png", buffer: png });
  await page.getByRole("checkbox").check();
  await conferir(page);
  await page.getByRole("button", { name: "Ler a receita" }).click();
  await expect(page.getByRole("heading", { name: "1 remédio encontrado" })).toBeFocused();
  await conferir(page);
  await page.getByRole("button", { name: "Conferir e cadastrar Losartana" }).click();
  const form = page.getByRole("dialog", { name: "Conferir e cadastrar" });
  await expect(form.getByLabel("Nome do remédio")).toHaveValue("Losartana");
  await expect(form.getByLabel("Dose")).toHaveValue("");
  await expect(form.getByLabel("Horário 2", { exact: true })).toHaveValue("20:00");
  await conferir(page);
  await form.getByRole("button", { name: "Salvar remédio" }).click();
  await expect(form.getByText("Escolha a cor.")).toBeVisible();
  await form.getByLabel("Dose").fill("50 mg");
  await form.getByText("rosa", { exact: true }).click();
  await form.getByRole("button", { name: "Salvar remédio" }).click();
  await expect(page.getByRole("heading", { name: "1 remédio encontrado" })).toBeVisible();
  await page.getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByRole("heading", { name: "Losartana 50 mg" }).last()).toBeVisible();
  await excluirConta(page);
});

test("abre e marca a dose sem internet, mesmo recarregando", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ver painel de exemplo" }).click();
  await expect(page.getByRole("heading", { name: "Doses de hoje" })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.context().setOffline(true);
  await page.goto("/pessoa");
  await page.getByRole("button", { name: "Já tomei" }).click();
  await page.goto("/painel");
  await expect(page.getByRole("button", { name: /Desmarcar: Metformina/ }).first()).toBeVisible();
});
