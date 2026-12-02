import type { CardWork } from "@/lib/card";
import { WorkCard } from "./WorkCard";
import { WorkListProvider } from "./WorkListContext";

/**
 * 1820-style grid: 1 column on mobile, 2 on desktop, every 5th card full width (mosaic rhythm).
 * Every item is server-rendered for SEO; the reveal animation is progressive enhancement.
 */
export function WorkGrid({
  works,
  headingLevel = "h2",
  priorityCount = 2,
}: {
  works: CardWork[];
  headingLevel?: "h2" | "h3";
  priorityCount?: number;
}) {
  return (
    <WorkListProvider>
      <ul className="grid gap-x-6 gap-y-12 md:grid-cols-2 md:gap-y-16">
        {works.map((w, i) => {
          const wide = i % 5 === 4;
          return (
            <li
              key={w.slug}
              data-reveal
              // Cards beyond the first screen skip rendering until they approach the viewport.
              className={`${wide ? "md:col-span-2" : ""} ${i >= 4 ? "cv-auto" : ""}`}
            >
              <WorkCard work={w} wide={wide} priority={i < priorityCount} headingLevel={headingLevel} />
            </li>
          );
        })}
      </ul>
    </WorkListProvider>
  );
}
