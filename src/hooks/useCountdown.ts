"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Cancellable countdown, used for auto-next when a film ends.
 * `progress` runs 0..1 for the ring; `remaining` is whole seconds for the label.
 */
export function useCountdown(seconds: number, onComplete: () => void) {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const done = useRef(onComplete);
  useEffect(() => {
    done.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / (seconds * 1000));
      setProgress(p);
      if (p >= 1) {
        setRunning(false);
        done.current();
      } else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [running, seconds]);

  const start = useCallback(() => {
    setProgress(0);
    setRunning(true);
  }, []);
  const cancel = useCallback(() => {
    setRunning(false);
    setProgress(0);
  }, []);

  return { running, progress, remaining: Math.ceil(seconds * (1 - progress)), start, cancel };
}
