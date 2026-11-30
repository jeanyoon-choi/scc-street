import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { listKeys, readR2Config } from "./r2";
import { mergeWorks, WORK_PREFIX, workFromKey, type Work } from "./works";

export const WORKS_TAG = "works";

// Cached like the photo listing; adding a work invalidates the tag.
export async function listWorks(): Promise<Work[]> {
  "use cache";
  cacheTag(WORKS_TAG);

  const config = readR2Config();
  if (!config) {
    cacheLife("minutes");
    return mergeWorks([]);
  }

  try {
    const keys = await listKeys(config, WORK_PREFIX);
    const stored = keys
      .map(workFromKey)
      .filter((work): work is Work => work !== null);
    cacheLife("hours");
    return mergeWorks(stored);
  } catch (error) {
    console.error("R2 work listing failed", error);
    cacheLife("minutes");
    return mergeWorks([]);
  }
}
