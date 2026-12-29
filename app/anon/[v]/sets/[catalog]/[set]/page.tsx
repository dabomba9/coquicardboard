export { default, generateMetadata } from "@/app/sets/[catalog]/[set]/page";
export const revalidate = 3600;

// Rendered on first request, then cached; nothing is prerendered at build.
export function generateStaticParams() {
  return [];
}
