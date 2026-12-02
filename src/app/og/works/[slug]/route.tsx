/* eslint-disable @next/next/no-img-element -- next/og renders <img>, not next/image */
import { ImageResponse } from "next/og";
import { OG_COLORS, OG_SIZE, OgWordmark, jpegDataUrl, ogFonts } from "@/lib/og";
import { typeLabel } from "@/lib/seo";
import { getAllWorks, getWorkBySlug } from "@/lib/wp";

export const revalidate = 3600;
const size = OG_SIZE;

export async function generateStaticParams() {
  return (await getAllWorks()).map((w) => ({ slug: w.slug }));
}

/** Work share image: the thumbnail full bleed, the title in display type, the KEYSTONE wordmark. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getWorkBySlug(slug);
  const work = data?.work;
  const bg = work?.image ? await jpegDataUrl(work.image.src).catch(() => null) : null;
  const title = work?.title ?? "Keystone Films";
  const fontSize = title.length > 48 ? 76 : title.length > 28 ? 96 : 120;

  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: OG_COLORS.ink, position: "relative" }}>
      {bg && (
        <img
          alt=""
          src={bg}
          width={1200}
          height={630}
          style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }}
        />
      )}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 1200,
          height: 630,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 60,
          background: "linear-gradient(180deg, rgba(14,14,14,0.5) 0%, rgba(14,14,14,0.1) 35%, rgba(14,14,14,0.9) 100%)",
        }}
      >
        <OgWordmark size={40} />
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontFamily: "Display",
              fontSize,
              lineHeight: 0.9,
              color: OG_COLORS.paper,
              textTransform: "uppercase",
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
          {work && (
            <div
              style={{
                display: "flex",
                gap: 20,
                fontFamily: "Mono",
                fontSize: 24,
                letterSpacing: 2,
                color: OG_COLORS.paper,
              }}
            >
              <span style={{ color: OG_COLORS.orange }}>{typeLabel[work.primaryType].toUpperCase()}</span>
              {work.director && <span>{work.director.toUpperCase()}</span>}
            </div>
          )}
        </div>
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
