import { useState } from "react";
import type { SyncClient } from "../sync/client";
import type { SyncQueue } from "../sync/queue";

export interface SyncPanelProps {
  queue: SyncQueue;
  client: Pick<SyncClient, "upload">;
  token: string;
  onUploaded: (revision: number) => void;
}

export function SyncPanel({ queue, client, token, onUploaded }: SyncPanelProps) {
  const [status, setStatus] = useState<"local" | "sending" | "synced" | "conflict" | "error">("local");
  const [pending, setPending] = useState(queue.pending());

  const sync = async () => {
    setStatus("sending");
    const result = await queue.flush(client, token);
    setPending(result.pending);
    if (result.conflict) {
      setStatus("conflict");
      return;
    }
    if (result.uploaded > 0) {
      setStatus("synced");
      onUploaded(result.revision ?? result.uploaded);
      return;
    }
    setStatus(result.pending > 0 ? "error" : "synced");
  };

  const label = {
    local: "Локально",
    sending: "Отправляется",
    synced: "На сервере",
    conflict: "Конфликт",
    error: "Ошибка",
  }[status];

  return (
    <div className="sync-panel">
      <span className={`sync-status ${status}`}>{label}</span>
      <span>В очереди: {pending}</span>
      <button type="button" onClick={() => void sync()}>
        Синхронизировать
      </button>
      {status === "conflict" ? (
        <span className="sync-conflict">
          <button type="button">Оставить локальную</button>
          <button type="button">Загрузить серверную</button>
        </span>
      ) : null}
    </div>
  );
}
