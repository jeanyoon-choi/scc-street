// The SCC members who upload. A photo and a work each belong to one of them.

export const ARTISTS = [
  "최정윤",
  "김정훈",
  "박태우",
  "안채연",
  "여남규",
  "장은아",
  "허채영",
] as const;

export type Artist = (typeof ARTISTS)[number];

export function isArtist(value: string): value is Artist {
  return (ARTISTS as readonly string[]).includes(value);
}
