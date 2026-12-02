import { BracketLink } from "@/components/BracketLink";

/** Thin rule, a bracketed label, an optional count and an optional bracket link on the right. */
export function SectionHead({
  id,
  label,
  count,
  link,
}: {
  id: string;
  label: string;
  count?: number;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex items-center justify-between gap-4 border-t border-line pt-4 md:mb-12">
      <h2 id={id} className="label flex gap-3">
        <span>[ {label} ]</span>
        {count !== undefined && <span className="text-mute tabular-nums">({count})</span>}
      </h2>
      {link && <BracketLink href={link.href}>{link.label}</BracketLink>}
    </div>
  );
}
