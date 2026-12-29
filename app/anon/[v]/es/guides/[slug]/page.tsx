export { default, generateMetadata } from "@/app/es/guides/[slug]/page";
export const revalidate = 3600;

// Rendered on first request, then cached; nothing is prerendered at build.
export function generateStaticParams() {
  return [];
}
