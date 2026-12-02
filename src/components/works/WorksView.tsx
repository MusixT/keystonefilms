import { Suspense } from "react";
import { BracketLink } from "@/components/BracketLink";
import { toCardWork } from "@/lib/card";
import { jsonLdScript, SITE_URL } from "@/lib/seo";
import type { Work } from "@/lib/types";
import { filterLabel, filterPath, type WorksFilter } from "@/lib/works-nav";
import { ListBehaviour } from "./ListBehaviour";
import { ViewSwitch, ViewToggle, ViewToggleFallback } from "./ViewSwitch";
import { WorkGrid } from "./WorkGrid";
import { WorkIndex } from "./WorkIndex";

type Props = { all: Work[]; filter: WorksFilter };

/** Shared body of /works/, /commercials/ and /feature-films/. Server component: every title is in the HTML. */
export function WorksView({ all, filter }: Props) {
  const works = filter === "all" ? all : all.filter((w) => w.types.includes(filter));
  const counts: Record<WorksFilter, number> = {
    all: all.length,
    commercial: all.filter((w) => w.types.includes("commercial")).length,
    "feature-films": all.filter((w) => w.types.includes("feature-films")).length,
  };
  const cards = works.map((w) => toCardWork(w));
  const path = filterPath[filter];

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: filterLabel[filter],
    numberOfItems: works.length,
    itemListElement: works.map((w, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/works/${w.slug}/`,
      name: w.title,
    })),
  };

  return (
    <div className="px-4 pt-28 pb-24 md:px-8 md:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(itemList)} />

      <div className="flex items-end justify-between gap-4 border-b border-line pb-5">
        <h1 className="display min-w-0 text-[clamp(3rem,13vw,12rem)] text-balance">
          {filter === "all" ? "Works" : filterLabel[filter]}
        </h1>
        <p className="label mb-2 text-mute tabular-nums">({works.length})</p>
      </div>

      <div className="mt-5 mb-10 flex flex-col gap-4 md:mb-14 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Filter works">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {(["all", "commercial", "feature-films"] as const).map((f) => (
              <li key={f}>
                <BracketLink href={filterPath[f]} active={f === filter} className={f === filter ? "" : "text-mute"}>
                  {filterLabel[f]} <span className="tabular-nums">{counts[f]}</span>
                </BracketLink>
              </li>
            ))}
          </ul>
        </nav>
        <Suspense fallback={<ViewToggleFallback pathname={path} />}>
          <ViewToggle />
        </Suspense>
      </div>

      <Suspense fallback={<WorkGrid works={cards} />}>
        <ViewSwitch grid={<WorkGrid works={cards} />} index={<WorkIndex works={cards} />} />
        <ListBehaviour />
      </Suspense>
    </div>
  );
}
