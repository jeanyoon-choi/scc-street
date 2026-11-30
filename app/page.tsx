import { Archive } from "@/components/archive";
import { listPhotos } from "@/lib/photos";

export default async function Page() {
  const { photos, status } = await listPhotos();
  return <Archive initial={photos} status={status} />;
}
