import { test, expect } from "@playwright/test";

test("Draw-like sheet: isometric picker, views, zoom, playback", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Draw UI");
  await page.getByRole("button", { name: /создать/i }).click();

  await page.getByRole("button", { name: /Кубик 11/ }).click();
  await page.locator("[data-cell='1-1']").click();
  await page.getByRole("button", { name: "Старт", exact: true }).click();
  await page.getByRole("button", { name: /Кубик MK/ }).click();
  await page.locator("[data-cell='2-1']").click();

  await page.getByRole("button", { name: "Рядом" }).click();
  await expect(page.locator("[data-sheet-level]").first()).toBeVisible();
  await page.getByRole("button", { name: "Стопка" }).click();
  await expect(page.getByRole("slider", { name: /масштаб/i })).toBeVisible();
  await page.getByRole("button", { name: "Играть" }).click();
  await expect(page.locator("[data-ball]")).toBeVisible();
  await page.screenshot({ path: "test-results/draw-ui.png", fullPage: true });
});

test("resize blocks while a cube is outside", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Resize");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.getByRole("button", { name: /Кубик 2/ }).click();
  await page.locator("[data-cell='8-1']").click();
  await page.getByRole("button", { name: "Ещё" }).click();
  await page.getByLabel(/колонки/i).fill("6");
  await expect(page.getByText(/вне листа/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /применить/i })).toBeDisabled();
  await page.getByRole("button", { name: /отмена/i }).click();
  await expect(page.locator("[data-cube-type='2']")).toBeVisible();
});
