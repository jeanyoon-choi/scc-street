import { cleanTitle, isArtist } from "@/components/archive/model";
import {
  addWork,
  fail,
  gate,
  readR2Config,
} from "@/components/archive/server";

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

  try {
    return Response.json({ work: await addWork(config, artist, title) });
  } catch (error) {
    console.error("R2 work write failed", error);
    return fail(502, "저장소에 적지 못했습니다.");
  }
}
