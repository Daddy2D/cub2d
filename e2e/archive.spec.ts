import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const createAndSave = async (page: import("@playwright/test").Page, title: string) => {
  await page.getByLabel(/Заголовок/).fill(title);
  await page.getByRole("button", { name: /создать/i }).click();
  await page.getByRole("button", { name: "В меню" }).click();
  await page.getByRole("button", { name: "Сохранить и выйти" }).click();
  await expect(page.locator(".project-open", { hasText: title })).toBeVisible();
};

test("exports all works and imports the archive into a clean browser", async ({ page, browser }) => {
  await page.goto("/");
  await createAndSave(page, "Работа A");
  await createAndSave(page, "Работа B");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Экспорт всех работ" }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).not.toBeNull();

  const archive = JSON.parse(await readFile(path!, "utf8"));
  expect(archive.kind).toBe("cuboro-works");
  expect(archive.projects.map((project: { title: string }) => project.title).sort()).toEqual([
    "Работа A",
    "Работа B",
  ]);

  const cleanContext = await browser.newContext();
  const clean = await cleanContext.newPage();
  await clean.goto("/");
  await clean.locator('input[type="file"]').setInputFiles(path!);
  await expect(clean.locator(".project-open", { hasText: "Работа A" })).toBeVisible();
  await expect(clean.locator(".project-open", { hasText: "Работа B" })).toBeVisible();
  await cleanContext.close();
});
