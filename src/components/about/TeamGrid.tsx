"use client";

import Image from "next/image";
import type { TeamMember } from "@/content/team";
import { useCenteredItem } from "@/hooks/useCenteredItem";
import { useFinePointer } from "@/hooks/useMedia";

/**
 * "Meet our team". Photos in black and white; colour on hover (fine pointers) or, on touch,
 * when the card is near the centre of the screen (no tap needed, and a tap is never required).
 */
export function TeamGrid({ team }: { team: TeamMember[] }) {
  const fine = useFinePointer();
  const { activeId, register } = useCenteredItem(!fine, 0.4);

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-14 lg:grid-cols-4">
      {team.map((m, i) => (
        <li
          key={m.name}
          ref={register(m.name)}
          data-reveal
          data-active={activeId === m.name || undefined}
          className="team-card group"
        >
          <div className="relative aspect-[4/5] overflow-hidden bg-ink-2">
            {m.photo && (
              <Image
                src={m.photo}
                alt={m.name}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                priority={i < 2}
                className="team-card__photo object-cover object-top"
              />
            )}
          </div>
          <h3 className="display mt-4 text-[clamp(1.5rem,5vw,2.25rem)] text-balance">{m.name}</h3>
          <p className="label mt-2 text-mute">{m.role}</p>
          <p className="mt-3 font-serif text-lg leading-snug text-paper/90 italic md:text-xl">{m.quote}</p>
        </li>
      ))}
    </ul>
  );
}
