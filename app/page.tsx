import { Archive } from "@/components/archive";
import { listPhotos } from "@/lib/photos";
import { listWorks } from "@/lib/work-list";

export default async function Page() {
  const [{ photos, status }, works] = await Promise.all([
    listPhotos(),
    listWorks(),
  ]);
  return <Archive initial={photos} works={works} status={status} />;
}
