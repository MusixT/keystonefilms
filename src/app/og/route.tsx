/* eslint-disable @next/next/no-img-element -- next/og renders <img>, not next/image */
import { ImageResponse } from "next/og";
import { offices } from "@/content/offices";
import { OG_COLORS, OG_SIZE, OgWordmark, jpegDataUrl, ogFonts, publicFile } from "@/lib/og";

export const dynamic = "force-static";
const size = OG_SIZE;

/** Default share image: the four office reels as strips, the wordmark and the four cities. */
export async function GET() {
  const strips = await Promise.all(offices.map(async (o) => jpegDataUrl(await publicFile(o.reelPoster), 300, 630)));

  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: OG_COLORS.ink, position: "relative" }}>
      {strips.map((src, i) => (
        <img key={i} alt="" src={src} width={300} height={630} style={{ objectFit: "cover" }} />
      ))}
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
          padding: 64,
          background:
            "linear-gradient(180deg, rgba(14,14,14,0.55) 0%, rgba(14,14,14,0.2) 40%, rgba(14,14,14,0.85) 100%)",
        }}
      >
        <OgWordmark size={56} />
        <div
          style={{
            display: "flex",
            gap: 36,
            fontFamily: "Mono",
            fontSize: 24,
            letterSpacing: 2,
            color: OG_COLORS.paper,
          }}
        >
          {offices.map((o) => (
            <span key={o.id}>{o.city.toUpperCase()}</span>
          ))}
        </div>
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
