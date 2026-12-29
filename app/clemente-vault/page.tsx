import type { Metadata } from "next";
import { getViewUser } from "@/lib/view-user";
import { ClementeVaultView, metadataFor } from "@/components/views/clemente-vault-view";
import type { SearchParamsRecord } from "@/lib/vault-filter";

// Self-canonical for plain pagination, hub canonical for filtered views — see vaultCanonical.
export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParamsRecord> }): Promise<Metadata> {
  return metadataFor(await searchParams);
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  return <ClementeVaultView sp={await searchParams} user={await getViewUser()} />;
}
