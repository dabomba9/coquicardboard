import { getViewUser } from "@/lib/view-user";
import { HierarchyView } from "@/components/views/hierarchy-view";

export { metadata } from "@/components/views/hierarchy-view";

export default async function Page() {
  return <HierarchyView user={await getViewUser()} />;
}
