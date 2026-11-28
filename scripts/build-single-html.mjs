// Собирает один HTML-файл: вшивает скрипты и стили внутрь index.html.
// Нужен для раздачи, когда приложение открывают двойным щелчком по файлу:
// браузер на file:// блокирует внешние модули по CORS.
//
// Запуск: node scripts/build-single-html.mjs <dist-каталог> <каталог-результата>

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";

const [source = "dist-file", target = "dist-html"] = process.argv.slice(2);

const htmlPath = join(source, "index.html");
let html = await readFile(htmlPath, "utf8");

const scriptTag = /<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g;
const styleTag = /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/g;

const readAsset = async (url) => readFile(join(source, url.replace(/^\.?\//, "")), "utf8");

// Скрипты: модуль вшивается как инлайновый module-скрипт.
// Замена только через функцию: в минифицированном коде есть `$`, и строковая
// замена истолковала бы `$&`, `$'` как шаблоны и размножила теги.
for (const [tag, url] of [...html.matchAll(scriptTag)].map((m) => [m[0], m[1]])) {
  const code = (await readAsset(url)).replace(/<\/script/gi, "<\\/script");
  html = html.replace(tag, () => `<script type="module">\n${code}\n</script>`);
}

// Стили: внешний файл превращается в блок style.
for (const [tag, url] of [...html.matchAll(styleTag)].map((m) => [m[0], m[1]])) {
  const css = (await readAsset(url)).replace(/<\/style/gi, "<\\/style");
  html = html.replace(tag, () => `<style>\n${css}\n</style>`);
}

// Манифест и иконка на file:// не работают и дают ошибки в консоли.
html = html.replace(/<link\b[^>]*rel="manifest"[^>]*>\s*/gi, "");
html = html.replace(/<link\b[^>]*rel="icon"[^>]*>\s*/gi, "");

await mkdir(target, { recursive: true });
const outPath = join(target, "index.html");
await writeFile(outPath, html, "utf8");

const size = Buffer.byteLength(html);
console.log(`Готово: ${outPath}, ${(size / 1024 / 1024).toFixed(2)} МБ`);
