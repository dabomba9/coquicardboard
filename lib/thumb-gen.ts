import sharp from "sharp";
import { THUMB_WIDTH } from "./thumbs";

export async function makeThumb(original: Buffer): Promise<Buffer> {
  return sharp(original)
    .rotate()
    .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
}
