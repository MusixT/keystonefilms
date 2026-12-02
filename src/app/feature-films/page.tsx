import type { Metadata } from "next";
import { WorksView } from "@/components/works/WorksView";
import { DEFAULT_DESCRIPTION } from "@/lib/seo";
import { getAllWorks } from "@/lib/wp";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Feature Films & Series",
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/feature-films/" },
  openGraph: { title: "Feature Films & Series", url: "/feature-films/" },
};

export default async function Page() {
  return <WorksView all={await getAllWorks()} filter="feature-films" />;
}
