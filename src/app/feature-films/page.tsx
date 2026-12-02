import type { Metadata } from "next";
import { WorksView } from "@/components/works/WorksView";
import { pageMetadata } from "@/lib/seo";
import { getAllWorks } from "@/lib/wp";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({ title: "Feature Films & Series", path: "/feature-films/" });

export default async function Page() {
  return <WorksView all={await getAllWorks()} filter="feature-films" />;
}
