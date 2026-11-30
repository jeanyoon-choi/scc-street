import { revalidateTag } from "next/cache";
import sharp from "sharp";
import { isArtist } from "@/lib/artists";
import { fail, gate } from "@/lib/gate";
import {
  decodePhotoId,
  encodePhotoId,
  isValidPosition,
  photoKey,
  thumbKey,
  toPhoto,
} from "@/lib/photo-key";
import { PHOTOS_TAG } from "@/lib/photos";
import { deleteKey, putWebp, readR2Config } from "@/lib/r2";
import { isWorkId } from "@/lib/works";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const PHOTO_EDGE = 1600;
const PHOTO_QUALITY = 80;
const THUMB_EDGE = 240;
const THUMB_QUALITY = 70;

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

  let photo: Buffer;
  let thumb: Buffer;
  try {
    const source = sharp(Buffer.from(await file.arrayBuffer())).rotate();
    photo = await source
      .clone()
      .resize({
        width: PHOTO_EDGE,
        height: PHOTO_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: PHOTO_QUALITY })
      .toBuffer();
    thumb = await source
      .clone()
      .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "cover" })
      .webp({ quality: THUMB_QUALITY })
      .toBuffer();
  } catch {
    return fail(400, "사진을 읽지 못했습니다.");
  }

  const random = Math.random().toString(36).slice(2, 8).padEnd(6, "0");
  const id = encodePhotoId({ takenAt, lat, lng, name, workId }, random);

  try {
    await Promise.all([
      putWebp(config, photoKey(id), photo),
      putWebp(config, thumbKey(id), thumb),
    ]);
  } catch (error) {
    console.error("R2 upload failed", error);
    return fail(502, "저장소에 올리지 못했습니다.");
  }

  revalidateTag(PHOTOS_TAG, { expire: 0 });
  return Response.json({
    photo: toPhoto(id, config.publicUrl),
    bytes: photo.length,
  });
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
    await Promise.all([
      deleteKey(config, photoKey(id)),
      deleteKey(config, thumbKey(id)),
    ]);
  } catch (error) {
    console.error("R2 delete failed", error);
    return fail(502, "저장소에서 지우지 못했습니다.");
  }

  revalidateTag(PHOTOS_TAG, { expire: 0 });
  return Response.json({ id });
}
