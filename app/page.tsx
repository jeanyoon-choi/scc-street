import { ArchiveScreen } from "@/components/archive/screen";
import { listPhotos, listWorks } from "@/components/archive/server";

export default async function Page() {
  const [{ photos, status }, works] = await Promise.all([
    listPhotos(),
    listWorks(),
  ]);
  return <ArchiveScreen photos={photos} works={works} status={status} />;
}
