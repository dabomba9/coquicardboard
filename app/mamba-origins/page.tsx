import { getViewUser } from "@/lib/view-user";
import { MambaOriginsView } from "@/components/views/mamba-origins-view";

export { metadata } from "@/components/views/mamba-origins-view";

export default async function Page() {
  return <MambaOriginsView user={await getViewUser()} />;
}
