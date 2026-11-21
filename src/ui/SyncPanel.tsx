import { useEffect, useState } from "react";
import type { Project } from "../../shared/schema";
import type { SyncClient } from "../sync/client";
import type { SyncQueue } from "../sync/queue";

export interface SyncPanelProps {
  queue: SyncQueue;
  client: Pick<SyncClient, "upload" | "getProject">;
  token: string;
  onUploaded: (revision: number) => void;
  onServerProject?: (project: Project, revision: number) => void;
}

export function SyncPanel({ queue, client, token, onUploaded, onServerProject }: SyncPanelProps) {
  const [status, setStatus] = useState<"local" | "sending" | "synced" | "conflict" | "error">("local");
  const [pending, setPending] = useState(queue.pending());
  const [conflictRevision, setConflictRevision] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setPending(queue.pending()), 500);
    return () => window.clearInterval(timer);
  }, [queue]);

  const sync = async () => {
    setStatus("sending");
    const result = await queue.flush(client, token);
    setPending(result.pending);
    if (result.conflict) {
      setConflictRevision(result.conflictRevision ?? 0);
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

  const loadServer = async () => {
    const project = queue.firstProject();
    if (!project || !onServerProject) return;
    try {
      const result = await client.getProject(project.id, token);
      onServerProject(result.project, result.revision);
      queue.removeFirst();
      queue.removeFirst();
      setPending(queue.pending());
      setStatus("synced");
    } catch {
      setStatus("error");
    }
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
          <button
            type="button"
            onClick={() => {
              queue.resolveLocal(conflictRevision);
              setStatus("local");
            }}
          >
            Оставить локальную и повторить
          </button>
          <button type="button" onClick={() => void loadServer()} disabled={!onServerProject}>
            Загрузить серверную
          </button>
        </span>
      ) : null}
    </div>
  );
}
