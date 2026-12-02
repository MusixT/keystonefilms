/**
 * Keystone wordmark: the keystone (trapezoid, wider at the top) plus KEYSTONE in the display face.
 * The mark alone is used for the favicon, loader and play cursor.
 */
export function KeystoneMark({ className = "", title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <path d="M0 0H28L23 24H5Z" fill="currentColor" />
      <path d="M11 0H17L15.5 24H12.5Z" fill="var(--color-orange)" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="Keystone Films">
      <KeystoneMark className="h-[0.9em] w-auto" />
      <span className="display text-[1.15em] tracking-[0.14em]" aria-hidden>
        Keystone
      </span>
    </span>
  );
}
