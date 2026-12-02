import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** Shared pieces for the Open Graph images (next/og). */
export const OG_SIZE = { width: 1200, height: 630 };

export const OG_COLORS = { ink: "#0e0e0e", paper: "#f3efe9", mute: "#8c8a86", orange: "#d15e14" };

export async function ogFonts() {
  const dir = join(process.cwd(), "assets/og");
  const [display, mono] = await Promise.all([
    readFile(join(dir, "BigShoulders-800.ttf")),
    readFile(join(dir, "GeistMono-500.ttf")),
  ]);
  return [
    { name: "Display", data: display, weight: 800 as const, style: "normal" as const },
    { name: "Mono", data: mono, weight: 500 as const, style: "normal" as const },
  ];
}

/** next/og can't decode WebP (most WP thumbnails), so images go through sharp to a JPEG data URL. */
export async function jpegDataUrl(source: string | Buffer, width = 1200, height = 630) {
  const sharp = (await import("sharp")).default;
  const input = typeof source === "string" ? Buffer.from(await (await fetch(source)).arrayBuffer()) : source;
  const out = await sharp(input)
    .resize(width, height, { fit: "cover", position: "attention" })
    .jpeg({ quality: 80 })
    .toBuffer();
  return `data:image/jpeg;base64,${out.toString("base64")}`;
}

export async function publicFile(path: string) {
  return readFile(join(process.cwd(), "public", path));
}

/** The keystone mark (trapezoid wider at the top, orange keystone in the middle). */
export function OgMark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size * (28 / 24)} height={size} viewBox="0 0 28 24">
      <path d="M0 0H28L23 24H5Z" fill={OG_COLORS.paper} />
      <path d="M11 0H17L15.5 24H12.5Z" fill={OG_COLORS.orange} />
    </svg>
  );
}

export function OgWordmark({ size = 44 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.3 }}>
      <OgMark size={size} />
      <div
        style={{
          fontFamily: "Display",
          fontSize: size * 1.25,
          letterSpacing: size * 0.16,
          color: OG_COLORS.paper,
          lineHeight: 1,
        }}
      >
        KEYSTONE
      </div>
    </div>
  );
}
