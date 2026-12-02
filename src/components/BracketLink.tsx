import Link from "next/link";
import type { ComponentProps } from "react";

type Props = ComponentProps<typeof Link> & { active?: boolean };

/**
 * `[ LABEL ]` link. The label gets an orange underline on hover and keyboard focus,
 * and stays underlined when `active` (current page or filter).
 */
export function BracketLink({ active = false, className = "", children, ...props }: Props) {
  return (
    <Link
      {...props}
      aria-current={active ? "page" : undefined}
      data-active={active || undefined}
      className={`bracket-link label inline-flex items-center gap-[0.6ch] whitespace-nowrap ${className}`}
    >
      <span aria-hidden>[</span>
      <span className="bracket-link__label">{children}</span>
      <span aria-hidden>]</span>
    </Link>
  );
}
