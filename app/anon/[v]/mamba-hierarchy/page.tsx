import { MambaHierarchyView } from "@/components/views/mamba-hierarchy-view";

// CDN-cached copy served to visitors without a session (see proxy.ts).
export { metadata } from "@/components/views/mamba-hierarchy-view";
export const revalidate = 3600;

export default function Page() {
  return <MambaHierarchyView user={null} />;
}
