// Browser side of an upload: read where and when the photo was taken, then
// shrink it so the request stays small. The server converts it to WebP.

import { Refusal } from "./refusal";

const UPLOAD_EDGE = 1600;
// The server re-encodes to WebP, so this only has to survive one more pass.
const UPLOAD_QUALITY = 0.85;

export type Position = { lat: number; lng: number };

export type Prepared = {
  blob: Blob;
  takenAt: Date;
  // Null when the photo carries no position; the member then places it by
  // address.
  position: Position | null;
};

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    } catch {
      throw new Refusal("이 사진 형식은 열 수 없습니다.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

async function shrink(file: File): Promise<Blob> {
  const image = await decode(file);
  const scale = Math.min(1, UPLOAD_EDGE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Refusal("사진을 줄이지 못했습니다.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if ("close" in image) image.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", UPLOAD_QUALITY),
  );
  if (!blob) throw new Refusal("사진을 줄이지 못했습니다.");
  return blob;
}

export async function prepare(file: File): Promise<Prepared> {
  const { default: exifr } = await import("exifr");

  const gps = await exifr.gps(file).catch(() => undefined);
  const position =
    gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)
      ? { lat: gps.latitude, lng: gps.longitude }
      : null;

  const tags: { DateTimeOriginal?: unknown } | undefined = await exifr
    .parse(file, ["DateTimeOriginal"])
    .catch(() => undefined);
  const taken = tags?.DateTimeOriginal;
  const takenAt =
    taken instanceof Date && !Number.isNaN(taken.getTime())
      ? taken
      : new Date(file.lastModified || Date.now());

  return { blob: await shrink(file), takenAt, position };
}
