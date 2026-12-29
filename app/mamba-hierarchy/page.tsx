import { getViewUser } from "@/lib/view-user";
import { MambaHierarchyView } from "@/components/views/mamba-hierarchy-view";

export { metadata } from "@/components/views/mamba-hierarchy-view";

export default async function Page() {
  return <MambaHierarchyView user={await getViewUser()} />;
}
