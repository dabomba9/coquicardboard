import sharp from "sharp";
import { VARIANT_WIDTH, type Variant } from "./thumbs";

export async function makeVariant(original: Buffer, variant: Variant): Promise<Buffer> {
  return sharp(original)
    .rotate()
    .resize({ width: VARIANT_WIDTH[variant], withoutEnlargement: true })
    .webp({ quality: variant === "mid" ? 80 : 78 })
    .toBuffer();
}

export const makeThumb = (original: Buffer) => makeVariant(original, "thumb");
