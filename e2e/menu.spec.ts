import { test, expect } from "@playwright/test";

test("leaves to the menu with save and deletes the work", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Меню");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.locator(".cube-grid [data-iso-cube='2']").click();
  await page.locator("[data-cell='1-1']").click();
  await page.getByRole("button", { name: "В меню" }).click();
  await page.getByRole("button", { name: "Сохранить и выйти" }).click();
  await expect(page.getByRole("heading", { name: "Мои работы" })).toBeVisible();
  await expect(page.locator(".project-open", { hasText: "Меню" })).toBeVisible();
  await page.getByRole("button", { name: "Удалить работу Меню" }).click();
  await page.getByRole("dialog", { name: "Удалить работу" }).getByRole("button", { name: "Удалить" }).click();
  await expect(page.getByRole("heading", { name: "Мои работы" })).toHaveCount(0);
});

test("leaves without saving and keeps the opening version", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Черновик");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.getByLabel("Название работы").fill("Изменено");
  await page.getByRole("button", { name: "В меню" }).click();
  await page.getByRole("button", { name: "Без сохранения" }).click();
  await expect(page.locator(".project-open", { hasText: "Черновик" })).toBeVisible();
  await expect(page.getByText("Изменено")).toHaveCount(0);
});
