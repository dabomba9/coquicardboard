import type { Metadata } from "next";
import { getViewUser } from "@/lib/view-user";
import { CardDetailView, cardMetadata } from "@/components/views/card-detail-view";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return cardMetadata((await params).slug);
}

export default async function CardDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CardDetailView slug={slug} user={await getViewUser()} />;
}
