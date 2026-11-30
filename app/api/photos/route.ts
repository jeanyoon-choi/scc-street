import {
  decodePhotoId,
  isArtist,
  isValidPosition,
  isWorkId,
} from "@/components/archive/model";
import {
  fail,
  gate,
  readR2Config,
  removePhoto,
  storePhoto,
  TooLarge,
  Unreadable,
} from "@/components/archive/server";

// A Vercel function accepts 4.5 MB per request; the browser shrinks first.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request): Promise<Response> {
  const denied = gate(request);
  if (denied) return denied;

  const config = readR2Config();
  if (!config) return fail(503, "저장소가 서버에 설정되지 않았습니다.");

  const form = await request.formData();
  const file = form.get("file");
  const lat = Number(form.get("lat"));
  const lng = Number(form.get("lng"));
  const takenAt = new Date(String(form.get("takenAt") ?? ""));
  const name = String(form.get("name") ?? "");
  const workId = String(form.get("workId") ?? "");

  if (!(file instanceof File)) return fail(400, "사진이 없습니다.");
  if (file.size > MAX_UPLOAD_BYTES) return fail(413, "사진이 너무 큽니다.");
  if (!isValidPosition(lat, lng)) return fail(400, "위치 정보가 없습니다.");
  if (Number.isNaN(takenAt.getTime())) return fail(400, "촬영 시각이 없습니다.");
  if (!isArtist(name)) return fail(400, "이름을 골라 주세요.");
  if (!isWorkId(workId)) return fail(400, "작품을 골라 주세요.");

  try {
    const stored = await storePhoto(
      config,
      { takenAt, lat, lng, name, workId },
      Buffer.from(await file.arrayBuffer()),
    );
    return Response.json(stored);
  } catch (error) {
    if (error instanceof Unreadable) return fail(400, "사진을 읽지 못했습니다.");
    if (error instanceof TooLarge) return fail(413, "사진이 너무 큽니다.");
    console.error("R2 upload failed", error);
    return fail(502, "저장소에 올리지 못했습니다.");
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const denied = gate(request);
  if (denied) return denied;

  const config = readR2Config();
  if (!config) return fail(503, "저장소가 서버에 설정되지 않았습니다.");

  const body: unknown = await request.json().catch(() => null);
  const id =
    body && typeof body === "object" && "id" in body ? String(body.id) : "";
  if (!decodePhotoId(id)) return fail(400, "사진을 찾지 못했습니다.");

  try {
    await removePhoto(config, id);
    return Response.json({ id });
  } catch (error) {
    console.error("R2 delete failed", error);
    return fail(502, "저장소에서 지우지 못했습니다.");
  }
}
