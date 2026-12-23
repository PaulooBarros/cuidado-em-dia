import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const HORA = new Date("2026-03-10T13:10:00-03:00");
test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(HORA); });

async function conferir(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ; ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
async function abrirExemplo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Ver painel de exemplo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /dose/ })).toBeVisible();
}

test("cadastra a pessoa e um remédio, e a dose aparece na tela da pessoa", async ({ page }) => {
  await page.goto("/comecar");
  await conferir(page);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Escreva o nome de quem você cuida.")).toBeVisible();
  await page.getByLabel("Nome de quem você cuida").fill("Ana");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Adicionar remédio" }).click();
  await page.getByRole("button", { name: "Salvar remédio" }).click();
  await expect(page.getByLabel("Nome do remédio")).toHaveAccessibleDescription("Escreva o nome do remédio.");
  await conferir(page);
  await page.getByLabel("Nome do remédio").fill("Remédio teste");
  await page.getByLabel("Quantidade").fill("2");
  await page.getByLabel("Horário 1", { exact: true }).fill("13:30");
  await page.getByRole("button", { name: "Salvar remédio" }).click();
  await expect(page.getByText("2 comprimidos às 13:30")).toBeVisible();
  await page.goto("/pessoa");
  await expect(page.getByRole("heading", { name: "2 comprimidos" })).toBeVisible();
});

test("marcar, desfazer e marcar tudo chega ao painel", async ({ page }) => {
  await abrirExemplo(page);
  await page.getByRole("link", { name: "Abrir a tela de Lúcia" }).click();
  await expect(page.getByRole("button", { name: "Já tomei" })).toBeVisible();
  await expect(page.getByText("Metformina 850 mg")).toBeVisible();
  await conferir(page);
  await page.getByRole("button", { name: "Já tomei" }).click();
  await expect(page.getByText("Sinvastatina 20 mg")).toBeVisible();
  await page.getByRole("button", { name: "Desfazer, ainda não tomei" }).click();
  await expect(page.getByText("Metformina 850 mg")).toBeVisible();
  await page.getByRole("button", { name: "Tomar depois" }).click();
  await page.getByRole("button", { name: "Já tomei" }).click();
  await expect(page.getByRole("heading", { name: "Ainda falta" })).toBeVisible();
  await page.getByRole("button", { name: "Ver remédio" }).click();
  await page.getByRole("button", { name: "Já tomei" }).click();
  await expect(page.getByRole("heading", { name: "Já tomou tudo" })).toBeVisible();
  await conferir(page);
  await page.getByRole("link", { name: "Voltar ao painel" }).click();
  await expect(page.getByRole("button", { name: /Desmarcar: Metformina das 13:00/ })).toBeVisible();
});

test("dizer que está mal oferece ajuda e registra no diário", async ({ page }) => {
  await abrirExemplo(page);
  await page.goto("/pessoa");
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Já tomei" }).click();
  await page.getByRole("button", { name: "Como estou" }).click();
  await conferir(page);
  await page.getByRole("button", { name: "Mal", exact: true }).click();
  await conferir(page);
  await page.getByRole("button", { name: "peito" }).click();
  await expect(page.getByRole("link", { name: "SAMU 192" })).toHaveAttribute("href", "tel:192");
  await conferir(page);
  await page.goto("/painel/diario");
  await expect(page.getByText("Mal: peito")).toBeVisible();
});

test("parar um remédio pode ser desfeito, e apagar tudo volta ao cadastro", async ({ page }) => {
  await abrirExemplo(page);
  await page.goto("/painel/remedios");
  await page.getByRole("button", { name: "Parar de usar Losartana" }).click();
  await conferir(page);
  await page.getByRole("button", { name: "Parar remédio" }).click();
  await expect(page.getByRole("heading", { name: /Losartana/ })).toBeHidden();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByRole("heading", { name: /Losartana/ })).toBeVisible();
  await page.goto("/painel/ajustes");
  await page.getByRole("button", { name: "Apagar o exemplo" }).click();
  await page.getByRole("button", { name: "Apagar tudo" }).click();
  await expect(page.getByRole("heading", { name: "De quem você cuida?" })).toBeVisible();
});

test("guarda a foto do remédio", async ({ page }) => {
  await abrirExemplo(page);
  await page.goto("/painel/remedios");
  await page.getByRole("button", { name: "Editar Losartana" }).click();
  const png = await page.screenshot();
  await page.getByLabel("Usar foto").setInputFiles({ name: "caixa.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("button", { name: "Remover foto" })).toBeVisible();
  await page.getByRole("button", { name: "Salvar remédio" }).click();
  await page.reload();
  await expect(page.locator("main li img")).toHaveJSProperty("complete", true);
  expect(await page.locator("main li img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
});

for (const [rota, titulo] of [
  ["/", /Tomar o remédio certo/], ["/painel", /doses para tomar agora/], ["/painel/remedios", "Remédios"],
  ["/painel/diario", "Diário"], ["/painel/consulta", "Resumo para a consulta"], ["/painel/ajustes", "Ajustes"],
] as const) {
  test(`acessibilidade de ${rota}`, async ({ page }) => {
    await abrirExemplo(page);
    await page.goto(rota);
    await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
    await conferir(page);
  });
}

test("grava e guarda a voz da família", async ({ page }) => {
  await abrirExemplo(page);
  await page.goto("/painel/remedios");
  await page.getByRole("button", { name: "Editar Losartana" }).click();
  await page.getByRole("button", { name: "Gravar", exact: true }).click();
  await page.waitForTimeout(600); // tempo real de gravação
  await page.getByRole("button", { name: "Parar gravação" }).click();
  await expect(page.getByRole("button", { name: "Ouvir", exact: true })).toBeVisible();
  await conferir(page);
  await page.getByRole("button", { name: "Salvar remédio" }).click();
  await page.reload();
  await expect(page.getByText("Com a sua voz")).toBeVisible();
});

test("o resumo de exemplo cabe em uma folha A4", async ({ page }) => {
  await abrirExemplo(page);
  await page.goto("/painel/consulta");
  await expect(page.getByRole("heading", { name: "Doses marcadas" })).toBeVisible();
  const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true, printBackground: true });
  expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
});
