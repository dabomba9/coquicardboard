import type { Metadata } from "next";
import { SetView, setMetadata, type SetParams } from "@/components/views/set-view";

// CDN-cached copy served to visitors without a session (see proxy.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: SetParams }): Promise<Metadata> {
  return setMetadata(params);
}

export default async function Page({ params }: { params: SetParams }) {
  return <SetView params={params} user={null} />;
}

// Rendered on first request, then cached; nothing is prerendered at build.
export function generateStaticParams() {
  return [];
}
