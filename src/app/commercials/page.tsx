import type { Metadata } from "next";
import { WorksView } from "@/components/works/WorksView";
import { DEFAULT_DESCRIPTION } from "@/lib/seo";
import { getAllWorks } from "@/lib/wp";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Commercials",
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/commercials/" },
  openGraph: { title: "Commercials", url: "/commercials/" },
};

export default async function Page() {
  return <WorksView all={await getAllWorks()} filter="commercial" />;
}
