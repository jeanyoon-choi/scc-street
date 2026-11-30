// A photo is one WebP file. Everything known about it lives in its file name,
// so the bucket listing is the whole archive and there is no database.
//
//   <taken>_<lat>_<lng>_<random>_<name>_<work>
//   20261130T142005Z_37.551234_126.988123_k3f9ab_최정윤_brain-rot
//
// <work> is the id of a work in lib/works.ts. Photos stored before works
// existed end at <name>.

export type Photo = {
  id: string;
  takenAt: string;
  lat: number;
  lng: number;
  name: string;
  workId: string;
  url: string;
  thumbUrl: string;
};

export type PhotoFields = {
  takenAt: Date;
  lat: number;
  lng: number;
  name: string;
  workId: string;
};

export const PHOTO_PREFIX = "photos/";
export const THUMB_PREFIX = "thumbs/";
const EXTENSION = ".webp";
const NAME_LIMIT = 24;

export function cleanName(raw: string): string {
  return Array.from(raw.replace(/[\\/_\u0000-\u001f\u007f]/g, "").trim())
    .slice(0, NAME_LIMIT)
    .join("");
}

export function isValidPosition(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

function compactTime(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
}

function expandTime(compact: string): string | null {
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(compact);
  if (!match) return null;
  const [, y, mo, d, h, mi, s] = match;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}Z`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

export function encodePhotoId(fields: PhotoFields, random: string): string {
  const parts = [
    compactTime(fields.takenAt),
    fields.lat.toFixed(6),
    fields.lng.toFixed(6),
    random,
    cleanName(fields.name),
  ];
  if (fields.workId) parts.push(fields.workId);
  return parts.join("_");
}

export function decodePhotoId(
  id: string,
): Omit<Photo, "url" | "thumbUrl"> | null {
  const parts = id.split("_");
  if (parts.length < 5) return null;
  const takenAt = expandTime(parts[0]);
  const lat = Number(parts[1]);
  const lng = Number(parts[2]);
  if (!takenAt || !/^[a-z0-9]+$/.test(parts[3]) || !isValidPosition(lat, lng)) {
    return null;
  }
  // Six parts carry a work. More than six is an early photo whose free-text
  // name held underscores.
  if (parts.length === 6) {
    return { id, takenAt, lat, lng, name: parts[4], workId: parts[5] };
  }
  return { id, takenAt, lat, lng, name: parts.slice(4).join("_"), workId: "" };
}

export function photoKey(id: string): string {
  return `${PHOTO_PREFIX}${id}${EXTENSION}`;
}

export function thumbKey(id: string): string {
  return `${THUMB_PREFIX}${id}${EXTENSION}`;
}

export function idFromPhotoKey(key: string): string | null {
  if (!key.startsWith(PHOTO_PREFIX) || !key.endsWith(EXTENSION)) return null;
  return key.slice(PHOTO_PREFIX.length, -EXTENSION.length);
}

export function toPhoto(id: string, publicUrl: string): Photo | null {
  const decoded = decodePhotoId(id);
  if (!decoded) return null;
  const base = publicUrl.replace(/\/+$/, "");
  const file = `${encodeURIComponent(id)}${EXTENSION}`;
  return {
    ...decoded,
    url: `${base}/${PHOTO_PREFIX}${file}`,
    thumbUrl: `${base}/${THUMB_PREFIX}${file}`,
  };
}
