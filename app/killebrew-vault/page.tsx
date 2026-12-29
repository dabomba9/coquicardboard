import type { Metadata } from "next";
import { getViewUser } from "@/lib/view-user";
import { KillebrewVaultView, metadataFor } from "@/components/views/killebrew-vault-view";
import type { SearchParamsRecord } from "@/lib/vault-filter";

// Self-canonical for plain pagination, hub canonical for filtered views — see vaultCanonical.
export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParamsRecord> }): Promise<Metadata> {
  return metadataFor(await searchParams);
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  return <KillebrewVaultView sp={await searchParams} user={await getViewUser()} />;
}
