import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { idFromPhotoKey, PHOTO_PREFIX, toPhoto, type Photo } from "./photo-key";
import { listKeys, readR2Config } from "./r2";

export const PHOTOS_TAG = "photos";

export type PhotoList = {
  photos: Photo[];
  status: "ok" | "unconfigured" | "error";
};

// The bucket listing is the archive. It is cached and refreshed when the
// upload or delete route invalidates the tag, so visits do not list the bucket.
export async function listPhotos(): Promise<PhotoList> {
  "use cache";
  cacheTag(PHOTOS_TAG);

  const config = readR2Config();
  if (!config) {
    cacheLife("minutes");
    return { photos: [], status: "unconfigured" };
  }

  try {
    const keys = await listKeys(config, PHOTO_PREFIX);
    const photos: Photo[] = [];
    for (const key of keys) {
      const id = idFromPhotoKey(key);
      const photo = id ? toPhoto(id, config.publicUrl) : null;
      if (photo) photos.push(photo);
    }
    cacheLife("hours");
    return { photos, status: "ok" };
  } catch (error) {
    console.error("R2 listing failed", error);
    cacheLife("minutes");
    return { photos: [], status: "error" };
  }
}
