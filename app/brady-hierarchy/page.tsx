import { getViewUser } from "@/lib/view-user";
import { BradyHierarchyView } from "@/components/views/brady-hierarchy-view";

export { metadata } from "@/components/views/brady-hierarchy-view";

export default async function Page() {
  return <BradyHierarchyView user={await getViewUser()} />;
}
