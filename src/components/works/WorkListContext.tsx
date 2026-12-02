"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useCenteredItem } from "@/hooks/useCenteredItem";
import { useFinePointer } from "@/hooks/useMedia";

type Source = "pointer" | "center";

type Ctx = {
  activeSlug: string | null;
  /** "pointer" = hover or keyboard focus (siblings dim); "center" = touch scroll (no dimming). */
  source: Source | null;
  finePointer: boolean;
  activate: (slug: string) => void;
  deactivate: (slug: string) => void;
  register: (slug: string) => (el: Element | null) => void;
};

const WorkListContext = createContext<Ctx | null>(null);

/**
 * Shared state for a list of works: one active item at a time.
 * Fine pointers activate on hover/focus; touch devices activate the item nearest the screen centre.
 */
export function WorkListProvider({ children }: { children: React.ReactNode }) {
  const finePointer = useFinePointer();
  const [pointerSlug, setPointerSlug] = useState<string | null>(null);
  const { activeId: centerSlug, register } = useCenteredItem(!finePointer);

  const activate = useCallback((slug: string) => setPointerSlug(slug), []);
  const deactivate = useCallback((slug: string) => setPointerSlug((s) => (s === slug ? null : s)), []);

  const value = useMemo<Ctx>(() => {
    const activeSlug = pointerSlug ?? centerSlug;
    return {
      activeSlug,
      source: pointerSlug ? "pointer" : centerSlug ? "center" : null,
      finePointer,
      activate,
      deactivate,
      register,
    };
  }, [pointerSlug, centerSlug, finePointer, activate, deactivate, register]);

  return <WorkListContext.Provider value={value}>{children}</WorkListContext.Provider>;
}

export function useWorkList() {
  const ctx = useContext(WorkListContext);
  if (!ctx) throw new Error("useWorkList must be used inside <WorkListProvider>");
  return ctx;
}
