import { useEffect, useRef, useState } from "react";
import type { Project } from "../../shared/schema";

export type AutosaveStatus = "saved" | "saving" | "error";

export function useAutosave(
  project: Project,
  save: (project: Project) => Promise<void>,
  delay = 500,
): AutosaveStatus {
  const [status, setStatus] = useState<AutosaveStatus>("saved");
  const latest = useRef(project);
  latest.current = project;

  useEffect(() => {
    setStatus("saving");
    let cancelled = false;
    const timer = window.setTimeout(() => {
      save(project)
        .then(() => {
          if (!cancelled) setStatus("saved");
        })
        .catch(() => {
          if (!cancelled) setStatus("error");
        });
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [project, save, delay]);

  useEffect(() => {
    const flush = () => {
      void save(latest.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [save]);

  return status;
}
