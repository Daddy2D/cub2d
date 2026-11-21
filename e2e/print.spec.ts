import { test, expect } from "@playwright/test";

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
