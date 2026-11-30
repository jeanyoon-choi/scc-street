import type { Metadata } from "next";
import { Archive } from "@/components/archive";
import { listPhotos } from "@/lib/photos";
import { listWorks } from "@/lib/work-list";

export const metadata: Metadata = { title: "올리기 — SCC Street" };

export default async function Page() {
  const [{ photos, status }, works] = await Promise.all([
    listPhotos(),
    listWorks(),
  ]);
  return <Archive initial={photos} works={works} status={status} upload />;
}
