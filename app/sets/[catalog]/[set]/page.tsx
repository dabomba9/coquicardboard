import type { Metadata } from "next";
import { getViewUser } from "@/lib/view-user";
import { SetView, setMetadata, type SetParams } from "@/components/views/set-view";

// Request-time, like the vault pages (the catalog read needs the service-role env, which
// the build doesn't have). Signed-in visitors get their set progress; everyone else is
// served the CDN-cached copy under /anon (see proxy.ts).
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: SetParams }): Promise<Metadata> {
  return setMetadata(params);
}

export default async function SetPage({ params }: { params: SetParams }) {
  return <SetView params={params} user={await getViewUser()} />;
}
