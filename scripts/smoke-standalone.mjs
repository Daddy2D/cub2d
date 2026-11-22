import { chromium } from "@playwright/test";

const url = process.env.CUBORO_URL ?? "http://127.0.0.1:8090/";
const browser = await chromium.launch();
const page = await browser.newPage();
try {
  await page.goto(url);
  await page.getByLabel(/Заголовок/).fill("Standalone");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.locator(".cube-grid [data-iso-cube='2']").click();
  await page.locator("[data-cell='1-1']").click();
  const lesson = await page.getByText("Войти по коду урока").count();
  const cube = await page.locator("[data-cube-type='2']").count();
  const title = await page.getByLabel("Название работы").inputValue();
  console.log(`lesson=${lesson} cube=${cube} title=${title}`);
  if (lesson !== 0 || cube !== 1 || title !== "Standalone") process.exitCode = 1;
  await page.screenshot({ path: "test-results/standalone.png" });
} finally {
  await browser.close();
}
