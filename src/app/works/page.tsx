import type { Metadata } from "next";
import { WorksView } from "@/components/works/WorksView";
import { DEFAULT_DESCRIPTION } from "@/lib/seo";
import { getAllWorks } from "@/lib/wp";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Works",
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/works/" },
  openGraph: { title: "Works", url: "/works/" },
};

export default async function Page() {
  return <WorksView all={await getAllWorks()} filter="all" />;
}
