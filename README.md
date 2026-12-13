# Cub2D Browser

Офлайн-инструмент для уроков Cub2D: послойная 2D-схема, проверка маршрута шарика, счёт, печать на А4 и упрощённый 3D-вид. Опционально — локальный сервер учителя для сбора работ по классу.

Совместим с деревянными конструкторами типа CUBORO®.

![Редактор Cub2D: схема уровня, палитра кубиков, проверка маршрута](docs/screenshot.png)

## Что умеет

- Собирать трассу послойно на 2D-схеме: кубики, повороты, перевороты.
- Проверять маршрут шарика и считать очки — сразу, без запуска.
- Печатать бланк А4 для работы на бумаге.
- Показывать упрощённый 3D-вид собранной трассы.
- Собирать работы класса через локальный сервер учителя.
- Работать офлайн: PWA, данные в браузере.

## Требования

- Node.js 24 LTS для сборки и сервера.
- Браузер Chrome/Edge/Firefox с WebGL для 3D.

## Разработка

```bash
npm install
npm run dev
```

## Проверки

```bash
npm test          # Vitest: домен, UI, сервер
npm run build     # TypeScript + PWA
npm run test:e2e  # Playwright: редактор, печать, 3D, офлайн, LAN
```

Перед e2e соберите сервер: `npm run build:server`.

## Портативный сервер учителя

```bash
npm run build
npm run build:server
npm run package:server
```

Готовая папка — `release/cub2d-server`. Запуск: `start.cmd`. Инструкция: `docs/teacher-guide.md`.

## Структура

- `src/domain` — кубики, ориентации, маршрут, счёт, проверка.
- `src/render2d` — SVG-схема.
- `src/render3d` — Three.js.
- `src/print` — бланки А4.
- `src/ui` — редактор, урок, синхронизация.
- `server` — Fastify + SQLite.
- `shared` — Zod-схемы проекта и урока.
- `docs/superpowers/specs` — дизайн; `docs/superpowers/plans` — план и пилот.

## Данные

- В браузере: IndexedDB `cub2d`.
- На сервере: `cub2d.sqlite` рядом с `start.cmd`.
- Резервная копия: экспорт `.cub2d.json` или копия SQLite при остановленном сервере.

<!-- board-links -->
## Связи

- Заметки: [Разработка игры с ИИ](../../Obshuha/ai-game-dev-tips.md)
- Инструменты: [open-design-assets](../../tools/open-design-assets)
