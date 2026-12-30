import { catalogOgImage, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og";
import { getCatalogCounts } from "@/lib/queries";

export const alt = "The Brady Hierarchy · Coqui Cardboard";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  // Counts are a nice-to-have: a card without stats still shares fine, a card that
  // throws does not. Fall back to the static line if the catalog read fails.
  let subtitle = "Tom Brady's most significant cards";
  try {
    const { total, withImage } = await getCatalogCounts("brady-hierarchy");
    if (total) subtitle = `${total.toLocaleString()} cards · ${withImage.toLocaleString()} with images`;
  } catch {}
  return catalogOgImage("The Brady Hierarchy", subtitle);
}
