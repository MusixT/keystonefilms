import type { Metadata } from "next";
import Image from "next/image";
import { OfficeTime } from "@/components/OfficeClocks";
import { offices, siteCopy } from "@/content/offices";
import { DEFAULT_DESCRIPTION } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Contact",
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/contact-us/" },
  openGraph: { title: "Contact", url: "/contact-us/" },
};

const tel = (phone: string) => `tel:${phone.replace(/\s+/g, "")}`;

export default function ContactPage() {
  const words = siteCopy.contactHeading.split(" ");
  const i = words.length - 2;

  return (
    <div className="px-4 pt-28 pb-24 md:px-8 md:pt-36 md:pb-36">
      <h1 className="display mb-12 border-b border-line pb-6 text-[clamp(3rem,11vw,10rem)] text-balance md:mb-16">
        {words.slice(0, i).join(" ")}{" "}
        <em className="font-serif font-normal tracking-normal normal-case italic">{words[i]}</em>{" "}
        {words.slice(i + 1).join(" ")}
      </h1>

      <div className="grid gap-14 md:grid-cols-2 md:gap-x-6 xl:grid-cols-4">
        {offices.map((o) => (
          <section key={o.id} id={o.id} aria-labelledby={`${o.id}-h`} className="office-block scroll-mt-24">
            <div className="relative aspect-[16/7] overflow-hidden bg-ink-2">
              <Image
                src={o.reelPoster}
                alt=""
                fill
                sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="label mt-4 flex items-center justify-between text-mute">
              <span>{o.city}</span>
              <OfficeTime timeZone={o.timeZone} className="text-paper" />
            </div>
            <h2 id={`${o.id}-h`} className="display mt-3 text-[clamp(2.75rem,8vw,4.5rem)]">
              {o.country}
            </h2>
            <address className="mt-4 flex flex-col gap-5 not-italic">
              <p className="label normal-case">
                {o.addressLines.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </p>
              {o.phone && (
                <a href={tel(o.phone)} className="label self-start hover:text-sand">
                  {o.phone}
                </a>
              )}
              <ul className="flex flex-col gap-5 border-t border-line pt-5">
                {o.contacts.map((c) => (
                  <li key={c.name + c.role} className="label flex flex-col gap-1">
                    <span className="text-paper">{c.name}</span>
                    <span className="text-mute">{c.role}</span>
                    {c.phone && (
                      <a href={tel(c.phone)} className="self-start hover:text-sand">
                        {c.phone}
                      </a>
                    )}
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="self-start break-all normal-case hover:text-sand">
                        {c.email}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </address>
          </section>
        ))}
      </div>
    </div>
  );
}
