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
}

export class SyncQueue {
  private items: QueueItem[] = [];

  enqueue(project: Project): void {
    const existing = this.items.findIndex((item) => item.project.id === project.id);
    const next = { project, baseRevision: project.revision };
    if (existing >= 0) this.items[existing] = next;
    else this.items.push(next);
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
    while (this.items.length > 0) {
      const item = this.items[0];
      try {
        await client.upload(item.project, token, item.baseRevision);
        this.items.shift();
        uploaded += 1;
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "conflict") {
          conflict = true;
        }
        break;
      }
    }
    return { uploaded, pending: this.items.length, conflict };
  }
}
