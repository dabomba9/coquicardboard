import type { Metadata } from "next";
import { CardDetailView, cardMetadata } from "@/components/views/card-detail-view";

// CDN-cached copy served to visitors without a session (see proxy.ts). Cards are
// rendered on first request, then reused for an hour.
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return cardMetadata((await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CardDetailView slug={slug} user={null} />;
}

// Rendered on first request, then cached; nothing is prerendered at build.
export function generateStaticParams() {
  return [];
}
