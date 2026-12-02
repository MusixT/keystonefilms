"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import { PreviewVideo } from "@/components/video/PreviewVideo";
import type { CardWork } from "@/lib/card";
import { useWorkList } from "./WorkListContext";

type Props = {
  work: CardWork;
  /** Full-width tile in the mosaic rhythm: bigger image sizes. */
  wide?: boolean;
  priority?: boolean;
  headingLevel?: "h2" | "h3";
  className?: string;
};

/**
 * 16:9 preview, title, director. Hover or focus plays the preview and dims the other cards;
 * on touch the card nearest the screen centre plays. Must sit inside <WorkListProvider>.
 */
export function WorkCard({ work, wide = false, priority = false, headingLevel: H = "h3", className = "" }: Props) {
  const { activeSlug, source, finePointer, activate, deactivate, register } = useWorkList();
  const active = activeSlug === work.slug;
  const dimmed = source === "pointer" && activeSlug !== null && !active;

  return (
    <article
      ref={register(work.slug)}
      data-active={active || undefined}
      data-dimmed={dimmed || undefined}
      className={`work-card ${className}`}
    >
      <Link
        href={`/works/${work.slug}/`}
        transitionTypes={["nav-forward"]}
        data-cursor="play"
        className="group block outline-offset-4"
        onPointerEnter={(e) => e.pointerType === "mouse" && finePointer && activate(work.slug)}
        onPointerLeave={(e) => e.pointerType === "mouse" && deactivate(work.slug)}
        onFocus={() => activate(work.slug)}
        onBlur={() => deactivate(work.slug)}
      >
        {/* Morphs into the player stage on the work page (View Transitions, where supported). */}
        <ViewTransition name={`work-${work.slug}`} share="morph" default="none">
          <div>
            <PreviewVideo
              poster={work.image}
              vimeoUrl={work.vimeoUrl}
              src={work.previewMp4}
              active={active}
              priority={priority}
              sizes={wide ? "(min-width: 768px) calc(100vw - 4rem), 100vw" : "(min-width: 768px) 50vw, 100vw"}
            />
          </div>
        </ViewTransition>
        <H className="display mt-4 text-[clamp(1.75rem,5vw,2.25rem)] text-balance transition-colors duration-300 group-hover:text-sand group-focus-visible:text-sand">
          {work.title}
        </H>
        {work.director && <p className="label mt-2 text-mute">{work.director}</p>}
      </Link>
    </article>
  );
}
