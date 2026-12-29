import { MambaOriginsView } from "@/components/views/mamba-origins-view";

// CDN-cached copy served to visitors without a session (see proxy.ts).
export { metadata } from "@/components/views/mamba-origins-view";
export const revalidate = 3600;

export default function Page() {
  return <MambaOriginsView user={null} />;
}
