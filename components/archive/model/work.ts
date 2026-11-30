// The works shown in the street exhibition. Like a photo, a work added on the
// site is a file whose name is the record:
//
//   works/<id>_<artist>_<title>
//   works/k3f9ab_김정훈_어떤 작품
//
// The works below were known when the site was made and need no file.

import { isArtist, type Artist } from "./artists.ts";

export type Work = {
  id: string;
  artist: Artist;
  title: string;
};

export const WORK_PREFIX = "works/";
const TITLE_LIMIT = 60;

const seed = (artist: Artist, entries: [id: string, title: string][]): Work[] =>
  entries.map(([id, title]) => ({ id, artist, title }));

export const SEED_WORKS: readonly Work[] = [
  ...seed("최정윤", [
    ["brain-rot", "Brain Rot"],
    ["christmas-tree", "Last Christmas"],
    ["daechi-flyer", "AI 딸깍 입시학원"],
    ["left-right-kakao-talk", "극좌 극우 카톡"],
    ["left-right-naver-news", "극좌 극우 뉴스"],
    ["metro", "서울 지하철 노선도"],
    ["money-ball", "머니 볼"],
    ["plastic-dream", "플라스틱 드림 성형외과"],
    ["politician", "우리들의 일그러진 영웅"],
    ["politician-lie", "입만 열면 거짓말"],
    ["south-north-collage", "남북관계개선사업"],
    ["ddong-meong", "똥멍"],
  ]),
];

export function isWorkId(value: string): boolean {
  return /^[a-z0-9-]{1,40}$/.test(value);
}

export function cleanTitle(raw: string): string {
  return Array.from(raw.replace(/[\\/\u0000-\u001f\u007f]/g, "").trim())
    .slice(0, TITLE_LIMIT)
    .join("");
}

export function workKey(work: Work): string {
  return `${WORK_PREFIX}${work.id}_${work.artist}_${work.title}`;
}

export function workFromKey(key: string): Work | null {
  if (!key.startsWith(WORK_PREFIX)) return null;
  const parts = key.slice(WORK_PREFIX.length).split("_");
  if (parts.length < 3) return null;
  const [id, artist] = parts;
  const title = parts.slice(2).join("_");
  if (!isWorkId(id) || !isArtist(artist) || title.length === 0) return null;
  return { id, artist, title };
}

// The known works first, then the ones added on the site, without repeats.
export function mergeWorks(stored: Work[]): Work[] {
  const seen = new Set(SEED_WORKS.map((work) => work.id));
  const merged = [...SEED_WORKS];
  for (const work of stored) {
    if (seen.has(work.id)) continue;
    seen.add(work.id);
    merged.push(work);
  }
  return merged;
}

export function worksOf(works: readonly Work[], artist: string): Work[] {
  return works.filter((work) => work.artist === artist);
}

export function titleOfWork(works: readonly Work[], id: string): string {
  return works.find((work) => work.id === id)?.title ?? "";
}
