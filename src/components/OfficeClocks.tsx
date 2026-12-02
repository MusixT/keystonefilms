"use client";

import { useSyncExternalStore } from "react";
import { offices } from "@/content/offices";

const short: Record<string, string> = { Paris: "PAR", Prague: "PRG", Seoul: "SEL", Bucharest: "BUC" };

// One shared ticker for every clock on the page, snapped to the minute so all clocks flip together.
let minute = 0;
const listeners = new Set<() => void>();
let timer: number | undefined;

function tick() {
  minute = Math.floor(Date.now() / 60000);
  listeners.forEach((l) => l());
  timer = window.setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (listeners.size === 1) tick();
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) window.clearTimeout(timer);
  };
}

/** Current minute (epoch minutes), or null on the server and during hydration. */
export function useMinute() {
  return useSyncExternalStore(
    subscribe,
    () => minute || Math.floor(Date.now() / 60000),
    () => null,
  );
}

export function formatTime(min: number | null, timeZone: string) {
  if (min === null) return "--:--";
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(
    new Date(min * 60000),
  );
}

/** Live local time for each office. Renders placeholders on the server to avoid hydration mismatch. */
export function OfficeClocks({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const now = useMinute();

  return (
    <ul className={`label flex items-center gap-4 text-mute ${className}`} aria-label="Local time at our offices">
      {offices.map((o) => (
        <li key={o.id} className="tabular-nums">
          <abbr title={o.city} className="text-paper no-underline">
            {compact ? short[o.city] : o.city}
          </abbr>{" "}
          <time>{formatTime(now, o.timeZone)}</time>
        </li>
      ))}
    </ul>
  );
}

/** Single office clock, for the office panels and contact blocks. */
export function OfficeTime({ timeZone, className = "" }: { timeZone: string; className?: string }) {
  const now = useMinute();
  return <time className={`tabular-nums ${className}`}>{formatTime(now, timeZone)}</time>;
}
