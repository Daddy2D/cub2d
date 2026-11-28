import type { CuboroDatabase } from "./db";

/**
 * Хранилище в памяти для режима `file://`.
 *
 * Браузер не даёт IndexedDB на локальном файле: база живёт до перезагрузки
 * страницы, а запись падает с InvalidStateError. Для раздачи одним HTML-файлом
 * работы на диске не нужны — инструмент держит состояние в памяти сессии.
 *
 * Реализованы только те методы, которые использует приложение:
 * get, getAll, put, delete. Ключ берётся из поля `id`, как в keyPath у IndexedDB.
 */
export function createMemoryDb(): CuboroDatabase {
  const stores = new Map<string, Map<string, unknown>>();

  const store = (name: string): Map<string, unknown> => {
    let found = stores.get(name);
    if (!found) {
      found = new Map();
      stores.set(name, found);
    }
    return found;
  };

  const api = {
    async get(name: string, key: string) {
      return store(name).get(key);
    },
    async getAll(name: string) {
      return [...store(name).values()];
    },
    async put(name: string, value: { id?: string }) {
      const key = String(value.id ?? "");
      store(name).set(key, value);
      return key;
    },
    async delete(name: string, key: string) {
      return store(name).delete(key);
    },
  };

  return api as unknown as CuboroDatabase;
}
