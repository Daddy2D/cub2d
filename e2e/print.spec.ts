import { test, expect } from "@playwright/test";

test("print form 2 keeps both levels inside the sheet", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Форма 2");
  await page.getByLabel(/Размер листа/).selectOption("11x15");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.locator(".cube-grid [data-iso-cube='2']").click();
  await page.locator("[data-cell='1-1']").click();
  await page.getByRole("button", { name: "+" }).click();
  await page.locator(".cube-grid [data-iso-cube='2']").click();
  await page.locator("[data-cell='1-1']").click();
  await page.getByRole("button", { name: "Печать" }).click();
  await expect(page.locator("[data-sheet]")).toHaveCount(2);
  const sheets = await page.locator("[data-sheet]").all();
  for (const sheet of sheets) {
    const sheetBox = await sheet.boundingBox();
    const grid = sheet.locator("svg.print-grid");
    const gridBox = await grid.boundingBox();
    expect(sheetBox).not.toBeNull();
    expect(gridBox).not.toBeNull();
    expect(gridBox!.y + gridBox!.height).toBeLessThanOrEqual(sheetBox!.y + sheetBox!.height);
  }
});

test("print preview shows one A4 sheet", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Печать");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.getByRole("button", { name: /Кубик 2/ }).click();
  await page.locator("[data-cell='1-1']").click();
  await page.getByRole("button", { name: "Печать" }).click();
  await expect(page.locator("[data-sheet]")).toHaveCount(1);
  await expect(page.getByText("Лист 1 из 1")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await page.screenshot({ path: "test-results/print.png", fullPage: true });
});
