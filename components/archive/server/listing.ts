import "server-only";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { listKeys, readR2Config } from "./r2";

const HOUR = 60 * 60;

// The bucket's file names are the archive, and listing them is the one read
// that costs. Each prefix is listed once, kept for an hour, and listed again
// only after a route that writes calls `refreshListing`. A failed listing
// throws, so it is never the value that is kept.
export function cachedListing(prefix: string): () => Promise<string[]> {
  return unstable_cache(
    async () => {
      const config = readR2Config();
      if (!config) throw new Error("R2 is not configured");
      return listKeys(config, prefix);
    },
    ["listing", prefix],
    { tags: [prefix], revalidate: HOUR },
  );
}

export function refreshListing(prefix: string): void {
  revalidateTag(prefix, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/upload");
}
