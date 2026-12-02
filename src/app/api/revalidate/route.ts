import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Called by the WordPress mu-plugin (wordpress/keystone-revalidate.php) whenever a Work is saved,
 * so new projects show up on the site within seconds instead of waiting for the hourly refresh.
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-revalidate-secret");
  if (!process.env.REVALIDATE_SECRET || secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  revalidateTag("works", "max");
  return NextResponse.json({ ok: true, revalidated: "works", at: new Date().toISOString() });
}
