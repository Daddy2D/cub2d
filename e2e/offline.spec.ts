import { test, expect } from "@playwright/test";

test("app reloads offline with the saved project", async ({ page, context }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByLabel(/Заголовок/).fill("Офлайн");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.waitForTimeout(1200);
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(resolve, 5000)),
      ]);
    }
  });
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByText("Мои работы")).toBeVisible();
  await expect(page.getByText("Офлайн")).toBeVisible();
});
