# CUBORO Browser — инструкции для агента

Офлайн-инструмент для уроков CUBORO: послойная 2D-схема, проверка маршрута шарика, счёт, печать на А4, упрощённый 3D-вид. Опционально — локальный сервер учителя для сбора работ по классу.

TypeScript, React 19, Three.js, Vite, Fastify 5, Zod. Приложение работает без сервера; сервер — надстройка, а не зависимость.

## Команды

Нужен Node.js 24+: сервер использует встроенный `node:sqlite`.

```powershell
npm install
npm run dev              # vite dev-сервер
npm run build            # tsc --noEmit && vite build (PWA)
npm run preview          # просмотр сборки
npm test                 # vitest run: домен, UI, сервер
npm run test:watch       # vitest в режиме наблюдения
npm run test:e2e         # playwright: редактор, печать, 3D, офлайн, LAN
npm run server           # tsx server/start.ts — локальный сервер учителя
npm run build:server     # esbuild → dist-server/index.cjs
npm run build:standalone # офлайн-сборка → dist-standalone
npm run package:linux    # standalone + архив для Linux
npm run package:server   # сборка портативного сервера → release/cuboro-server
```

Перед e2e собрать сервер: `npm run build:server`. Без сборки `lan.spec.ts` не падает, а **молча пропускается** (`test.skip` на отсутствии `dist-server/index.cjs`) — легко решить, что LAN проверен, когда он не запускался. Смотри число пропущенных в отчёте Playwright.

Перед коммитом: `npm test` и `npm run build`.

## Где что лежит

```
src/domain/     кубики, ориентации, маршрут, счёт, проверка, решатель — чистая логика
src/render2d/   SVG-схема: слои, изометрия, нотация, анимация шарика
src/render3d/   Three.js: сцена, камера, анимация
src/print/      бланки А4: раскладка и вид
src/storage/    IndexedDB (`cuboro`), репозиторий проектов, экспорт/импорт
src/sync/       клиент и очередь синхронизации с сервером
src/ui/         экраны: редактор, урок, панель кубиков, тулбар, статус, предупреждения
server/         Fastify: auth, db, routes/projects, routes/lessons, static
shared/schema.ts  Zod-схемы проекта и урока — общие для клиента и сервера
tests/          Vitest, структура зеркалит src/
e2e/            Playwright: editor, menu, print, 3d, offline, lan, archive, draw-ui
docs/           teacher-guide.md, linux-offline.md, design/, superpowers/
scripts/        упаковка Linux и сервера, smoke-тест standalone
```

Дизайн-решения и планы — `docs/superpowers/specs/` и `docs/superpowers/plans/`. Читать перед крупной переделкой: там зафиксировано, почему сделано именно так.

## Правила

- TypeScript strict, `noEmit`; сборка обязана проходить без ошибок типов.
- `src/domain/` — чистые функции. Никаких `document`, `window`, React и Three.js: домен тестируется в node-окружении и переносится куда угодно.
- Схемы данных только в `shared/schema.ts` (Zod). Не дублировать валидацию на клиенте и сервере — импортировать общую.
- Сервер не доверяет клиенту: проверка размера, авторства и формата проекта — на сервере, через ту же Zod-схему.
- Офлайн — основное состояние. Любая фича обязана работать без сервера; синхронизация только догоняет, а не блокирует интерфейс.
- Формат `.cuboro.json` и схему SQLite менять только с миграцией и тестом на старые файлы.
- Геометрия печати проверяется тестами в `tests/print/`, а не на глаз: бланк должен ложиться на А4 без обрезки.
- 3D — упрощённая визуализация, не источник истины. Расчёт маршрута живёт в домене.
- UI на русском, отдельного i18n нет. Подписи — в компонентах, не в домене.
- Новые зависимости — с обоснованием. Тянуть тяжёлый пакет ради одной функции не нужно.
- `dist/`, `dist-server/`, `dist-standalone/`, `release/`, `*.sqlite`, `jwt-secret.txt`, `test-results/` не коммитить — они уже в `.gitignore`.
- Коммиты: `тип: что сделал` (`feat`, `fix`, `docs`, `chore`, `test`, `refactor`). В конце сессии — `git push`.

## Данные и приватность

- В браузере: IndexedDB `cuboro`. На сервере: `cuboro.sqlite` рядом с `start.cmd`.
- Резервная копия — экспорт `.cuboro.json` или копия SQLite при остановленном сервере.
- На сервере лежат работы учеников. Имена, классы и тексты работ не выгружать в модель, не логировать в открытом виде, не использовать в примерах и тестах — только вымышленные.
- Пароли: `scrypt` с солью, сравнение через `timingSafeEqual`. Открытым текстом не хранить и не логировать.
- `jwt-secret.txt` — локальный секрет, в git не попадает. Не печатать его содержимое и не переносить в другие папки.

## Тесты

- `tests/` повторяет структуру `src/`: `tests/domain/`, `tests/render2d/`, `tests/ui/`, `tests/server/`, `tests/print/`.
- Домен — юнит-тесты на каждую функцию; UI — Testing Library; сервер — `tests/server/api.test.ts` на реальном Fastify через `buildServer({ dbPath: ":memory:" })`, без запуска процесса и без файла на диске.
- e2e — только то, что нельзя проверить юнитом: печать, 3D, офлайн-режим, LAN.
- Сломался тест — сначала понять, что изменилось в поведении, потом править тест. Подгонять ожидания под баг нельзя.

## Сборки и поставка

- Веб — `npm run build`, статика PWA.
- Офлайн для школы — `npm run build:standalone`, проверка `scripts/smoke-standalone.mjs`.
- Linux-пакет — `npm run package:linux`.
- Сервер учителя — `npm run build:server` + `npm run package:server` → `release/cuboro-server`, запуск `start.cmd`.
- Инструкция для учителя — `docs/teacher-guide.md`; ограничения офлайн-сборки — `docs/linux-offline.md`. Меняешь поведение — обнови инструкцию.

## Дизайн интерфейса

- Оформление берётся из `docs/design/` (пакет из библиотеки `E:\Daddy2D_Projects\tools\open-design-assets`), а не выдумывается заново.
- Перед работой над UI прочитать `docs/design/README.md` и `docs/design/DESIGN.md`.
- Цвета, радиусы, тени, отступы и типографика — только через `var(--*)` из `docs/design/tokens.css`. Сырые hex вне `:root` не писать.
- Один экран — один пакет токенов, не смешивать два стиля.
