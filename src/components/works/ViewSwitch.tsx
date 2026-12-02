"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

/** Reads ?view= on the client so list pages stay statically rendered. Grid is the server-rendered default. */
export function ViewSwitch({ grid, index }: { grid: React.ReactNode; index: React.ReactNode }) {
  return useSearchParams().get("view") === "index" ? index : grid;
}

export function ViewToggle() {
  const pathname = usePathname();
  const isIndex = useSearchParams().get("view") === "index";
  const item = (label: string, href: string, active: boolean) => (
    <Link
      href={href}
      scroll={false}
      replace
      aria-current={active ? "true" : undefined}
      data-active={active || undefined}
      className="bracket-link label inline-flex gap-[0.6ch] whitespace-nowrap text-mute data-[active]:text-paper"
    >
      <span aria-hidden>[</span>
      <span className="bracket-link__label">{label}</span>
      <span aria-hidden>]</span>
    </Link>
  );
  return (
    <nav aria-label="View" className="flex gap-4">
      {item("Grid", pathname, !isIndex)}
      {item("Index", `${pathname}?view=index`, isIndex)}
    </nav>
  );
}

/** Static fallback for the toggle (before the search params are known on the client). */
export function ViewToggleFallback({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="View" className="label flex gap-4 text-mute">
      <Link href={pathname} className="bracket-link text-paper" data-active>
        [ <span className="bracket-link__label">Grid</span> ]
      </Link>
      <Link href={`${pathname}?view=index`} className="bracket-link">
        [ <span className="bracket-link__label">Index</span> ]
      </Link>
    </nav>
  );
}
