import type { Metadata } from "next";
import { ClementeVaultView, metadataFor } from "@/components/views/clemente-vault-view";
import { vaultSegmentParams } from "@/lib/vault-filter";

// CDN-cached copy for visitors without a session (see proxy.ts). One cached page
// per distinct filter/sort/page combination, rendered on first request.
export const revalidate = 3600;

type Props = { params: Promise<{ q: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadataFor(vaultSegmentParams((await params).q));
}

export default async function Page({ params }: Props) {
  return <ClementeVaultView sp={vaultSegmentParams((await params).q)} user={null} />;
}

export function generateStaticParams() {
  return [];
}
