import { useEffect, useMemo, useState } from "react";
import type { RouteResult } from "../domain/solver";
import { buildBallPath, positionAt } from "../render3d/ballAnimation";

export interface PlaybackState {
  playing: boolean;
  t: number;
  speed: number;
  level?: number;
}

export interface PlaybackController {
  state: PlaybackState;
  play: () => void;
  pause: () => void;
  restart: () => void;
  setSpeed: (speed: number) => void;
  setTime: (t: number) => void;
}

export function usePlayback(route: RouteResult, level: number): PlaybackController {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [speed, setSpeed] = useState(1);
  const path = useMemo(() => buildBallPath(route), [route]);

  useEffect(() => {
    if (!playing || path.duration <= 0) return;
    const timer = window.setInterval(() => {
      setT((current) => {
        const next = current + (0.016 * speed) / path.duration;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
    }, 16);
    return () => window.clearInterval(timer);
  }, [playing, speed, path.duration]);

  const point = positionAt(path, t);
  const ballLevel = Math.min(6, Math.max(1, Math.ceil(point.z || level)));

  return {
    state: { playing, t, speed, level: ballLevel },
    play: () => {
      if (t >= 1) setT(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    restart: () => {
      setT(0);
      setPlaying(false);
    },
    setSpeed: (next) => setSpeed(next),
    setTime: (next) => setT(Math.min(1, Math.max(0, next))),
  };
}
