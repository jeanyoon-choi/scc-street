import "server-only";
import {
  mergeWorks,
  WORK_PREFIX,
  workFromKey,
  workKey,
  type Artist,
  type Work,
} from "../model";
import { cachedListing, refreshListing } from "./listing";
import { putMarker, readR2Config, type R2Config } from "./r2";

const listWorkKeys = cachedListing(WORK_PREFIX);

// The works known in advance, then the ones members added.
export async function listWorks(): Promise<Work[]> {
  const config = readR2Config();
  if (!config) return mergeWorks([]);

  try {
    const stored = (await listWorkKeys())
      .map(workFromKey)
      .filter((work): work is Work => work !== null);
    return mergeWorks(stored);
  } catch (error) {
    console.error("R2 work listing failed", error);
    return mergeWorks([]);
  }
}

// Returns the member's existing work of that title, or records a new one.
export async function addWork(
  config: R2Config,
  artist: Artist,
  title: string,
): Promise<Work> {
  const existing = (await listWorks()).find(
    (work) => work.artist === artist && work.title === title,
  );
  if (existing) return existing;

  const work: Work = {
    id: Math.random().toString(36).slice(2, 8).padEnd(6, "0"),
    artist,
    title,
  };
  await putMarker(config, workKey(work));
  refreshListing(WORK_PREFIX);
  return work;
}
