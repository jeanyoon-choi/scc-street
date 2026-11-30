import { revalidateTag } from "next/cache";
import { isArtist } from "@/lib/artists";
import { fail, gate } from "@/lib/gate";
import { putMarker, readR2Config } from "@/lib/r2";
import { listWorks, WORKS_TAG } from "@/lib/work-list";
import { cleanTitle, workKey, type Work } from "@/lib/works";

export async function POST(request: Request): Promise<Response> {
  const denied = gate(request);
  if (denied) return denied;

  const config = readR2Config();
  if (!config) return fail(503, "저장소가 서버에 설정되지 않았습니다.");

  const body: unknown = await request.json().catch(() => null);
  const input =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const artist = String(input.artist ?? "");
  const title = cleanTitle(String(input.title ?? ""));

  if (!isArtist(artist)) return fail(400, "이름을 골라 주세요.");
  if (title.length === 0) return fail(400, "작품 제목을 적어 주세요.");

  const existing = (await listWorks()).find(
    (work) => work.artist === artist && work.title === title,
  );
  if (existing) return Response.json({ work: existing });

  const work: Work = {
    id: Math.random().toString(36).slice(2, 8).padEnd(6, "0"),
    artist,
    title,
  };

  try {
    await putMarker(config, workKey(work));
  } catch (error) {
    console.error("R2 work write failed", error);
    return fail(502, "저장소에 적지 못했습니다.");
  }

  revalidateTag(WORKS_TAG, { expire: 0 });
  return Response.json({ work });
}
