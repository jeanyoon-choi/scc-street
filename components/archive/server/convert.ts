import "server-only";
import sharp from "sharp";
import { PHOTO_LIMIT_BYTES } from "../model";
import { fitUnder } from "./fit";

// Tried in order until the photo is under the limit: first the normal
// setting, then lower quality, then smaller.
const PHOTO_STEPS = [
  { edge: 1600, quality: 80 },
  { edge: 1600, quality: 70 },
  { edge: 1600, quality: 60 },
  { edge: 1280, quality: 60 },
  { edge: 1024, quality: 55 },
  { edge: 800, quality: 50 },
] as const;

const THUMB_EDGE = 240;
const THUMB_QUALITY = 70;

export type Converted = { photo: Buffer; thumb: Buffer };

export class TooLarge extends Error {}

// What is stored for one upload: the photo and a square thumbnail for its pin.
export async function toWebp(input: Buffer): Promise<Converted> {
  const source = sharp(input).rotate();

  const [fitted, thumb] = await Promise.all([
    fitUnder(PHOTO_LIMIT_BYTES, PHOTO_STEPS, ({ edge, quality }) =>
      source
        .clone()
        .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
        .webp({ quality })
        .toBuffer(),
    ),
    source
      .clone()
      .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "cover" })
      .webp({ quality: THUMB_QUALITY })
      .toBuffer(),
  ]);

  if (!fitted.fits) throw new TooLarge();
  return { photo: Buffer.from(fitted.bytes), thumb };
}
