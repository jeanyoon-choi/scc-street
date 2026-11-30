import type { Metadata } from "next";
import { ArchiveScreen } from "@/components/archive/screen";
import { listPhotos, listWorks } from "@/components/archive/server";

export const metadata: Metadata = { title: "올리기 — SCC Street" };

export default async function Page() {
  const [{ photos, status }, works] = await Promise.all([
    listPhotos(),
    listWorks(),
  ]);
  return <ArchiveScreen photos={photos} works={works} status={status} upload />;
}
