/**
 * Checks the data layer against the live WordPress API.
 * Run: npx tsx --conditions=react-server scripts/check-data.ts
 * (The react-server condition lets `import "server-only"` resolve outside Next.)
 */
import { getAllWorks, getWorkTypes } from "../src/lib/wp";

async function main() {
  const [works, terms] = await Promise.all([getAllWorks(), getWorkTypes()]);

  console.log(`Total works: ${works.length}`);

  console.log("\nCount per type (from works):");
  const perType = new Map<string, number>();
  for (const w of works) for (const t of w.types) perType.set(t, (perType.get(t) ?? 0) + 1);
  for (const [t, n] of perType) console.log(`  ${t}: ${n}`);
  console.log("Count per type (WordPress term counts):");
  for (const t of terms) console.log(`  ${t.slug}: ${t.count}`);

  const noType = works.filter((w) => w.types.length === 0);
  if (noType.length) console.log(`\nWorks with no work_type: ${noType.map((w) => w.slug).join(", ")}`);

  const missingImage = works.filter((w) => !w.image);
  console.log(`\nMissing image: ${missingImage.length}`);
  for (const w of missingImage) console.log(`  ${w.slug}`);

  const noVideo = works.filter((w) => w.video.provider === "none");
  console.log(`Video provider "none": ${noVideo.length}`);
  for (const w of noVideo) console.log(`  ${w.slug}: ${JSON.stringify(w.video.url)}`);

  const providers = new Map<string, number>();
  for (const w of works) providers.set(w.video.provider, (providers.get(w.video.provider) ?? 0) + 1);
  console.log(`Providers: ${[...providers].map(([p, n]) => `${p} ${n}`).join(", ")}`);

  const slugs = new Set<string>();
  const dupes = works.filter((w) => (slugs.has(w.slug) ? true : (slugs.add(w.slug), false)));
  if (dupes.length) console.log(`Duplicate slugs: ${dupes.map((w) => w.slug).join(", ")}`);

  console.log("\nFirst 3 works:");
  console.log(JSON.stringify(works.slice(0, 3), null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
