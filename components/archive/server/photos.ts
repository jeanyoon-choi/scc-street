import "server-only";
import {
  encodePhotoId,
  idFromPhotoKey,
  mediaKey,
  PHOTO_PREFIX,
  photoKey,
  thumbKey,
  toPhoto,
  type ListingStatus,
  type Photo,
  type PhotoFields,
} from "../model";
import { TooLarge, toWebp } from "./convert";
import { cachedListing, refreshListing } from "./listing";
import {
  deleteKey,
  getBytes,
  putWebp,
  readR2Config,
  type R2Config,
} from "./r2";

export type PhotoList = { photos: Photo[]; status: ListingStatus };

const listPhotoKeys = cachedListing(PHOTO_PREFIX);

export async function listPhotos(): Promise<PhotoList> {
  const config = readR2Config();
  if (!config) return { photos: [], status: "unconfigured" };

  try {
    const photos: Photo[] = [];
    for (const key of await listPhotoKeys()) {
      const id = idFromPhotoKey(key);
      const photo = id ? toPhoto(id) : null;
      if (photo) photos.push(photo);
    }
    return { photos, status: "ok" };
  } catch (error) {
    console.error("R2 photo listing failed", error);
    return { photos: [], status: "error" };
  }
}

// Converts the upload and stores it under a name that carries its fields.
// Throws `Unreadable` when the bytes are not an image.
export class Unreadable extends Error {}

export async function storePhoto(
  config: R2Config,
  fields: PhotoFields,
  input: Buffer,
): Promise<{ photo: Photo; bytes: number }> {
  const converted = await toWebp(input).catch((error: unknown) => {
    throw error instanceof TooLarge ? error : new Unreadable();
  });

  const random = Math.random().toString(36).slice(2, 8).padEnd(6, "0");
  const id = encodePhotoId(fields, random);
  await Promise.all([
    putWebp(config, photoKey(id), converted.photo),
    putWebp(config, thumbKey(id), converted.thumb),
  ]);
  refreshListing(PHOTO_PREFIX);

  const photo = toPhoto(id);
  if (!photo) throw new Error(`stored photo id does not decode: ${id}`);
  return { photo, bytes: converted.photo.length };
}

// The bytes behind a media address, or null when it names nothing stored.
export async function readMedia(
  config: R2Config,
  folder: string,
  file: string,
): Promise<Uint8Array | null> {
  const key = mediaKey(folder, file);
  return key ? getBytes(config, key) : null;
}

export async function removePhoto(config: R2Config, id: string): Promise<void> {
  await Promise.all([
    deleteKey(config, photoKey(id)),
    deleteKey(config, thumbKey(id)),
  ]);
  refreshListing(PHOTO_PREFIX);
}
