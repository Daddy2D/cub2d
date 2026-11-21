import type { Project } from "../../shared/schema";
import type { SyncClient } from "./client";

interface QueueItem {
  project: Project;
  baseRevision: number;
}

export interface FlushResult {
  uploaded: number;
  pending: number;
  conflict: boolean;
  revision?: number;
  conflictRevision?: number;
}

const STORAGE_KEY = "cuboro-sync-queue";

export class SyncQueue {
  private items: QueueItem[];

  constructor(private storageKey = STORAGE_KEY) {
    this.items = this.load();
  }

  private load(): QueueItem[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as QueueItem[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.items));
    } catch {
      // Storage may be unavailable; the in-memory queue still works.
    }
  }

  enqueue(project: Project): void {
    const existing = this.items.findIndex((item) => item.project.id === project.id);
    const next = { project, baseRevision: project.revision };
    if (existing >= 0) this.items[existing] = next;
    else this.items.push(next);
    this.persist();
  }

  pending(): number {
    return this.items.length;
  }

  async flush(
    client: Pick<SyncClient, "upload">,
    token: string,
  ): Promise<FlushResult> {
    let uploaded = 0;
    let conflict = false;
    let revision: number | undefined;
    let conflictRevision: number | undefined;
    while (this.items.length > 0) {
      const item = this.items[0];
      try {
        const result = await client.upload(item.project, token, item.baseRevision);
        revision = result.revision;
        this.items.shift();
        uploaded += 1;
        this.persist();
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "conflict") {
          conflict = true;
          conflictRevision = (error as { revision?: number }).revision;
        }
        break;
      }
    }
    return { uploaded, pending: this.items.length, conflict, revision, conflictRevision };
  }

  resolveLocal(revision: number): void {
    if (this.items[0]) {
      this.items[0].baseRevision = revision;
      this.persist();
    }
  }

  firstProject(): Project | undefined {
    return this.items[0]?.project;
  }

  removeFirst(): void {
    this.items.shift();
    this.persist();
  }
}
