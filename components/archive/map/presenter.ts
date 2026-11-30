import type { Photo } from "../model";

export type Point = { lat: number; lng: number };

// Which pins to take off the map and which photos still need one.
export function diffPins(
  shown: Iterable<string>,
  photos: readonly Photo[],
): { removed: string[]; added: Photo[] } {
  const current = new Set(shown);
  const wanted = new Set(photos.map((photo) => photo.id));
  return {
    removed: [...current].filter((id) => !wanted.has(id)),
    added: photos.filter((photo) => !current.has(photo.id)),
  };
}

export type Framing =
  | { kind: "fit"; points: Point[] }
  | { kind: "center"; point: Point; closeIn: boolean };

// How the map should move for newly added pins. The first pins set the view:
// several are fitted, one is centred close in. Later pins only recentre, so a
// member sees the photo they just uploaded without losing their zoom.
export function frame(added: readonly Photo[], framed: boolean): Framing | null {
  if (added.length === 0) return null;
  if (!framed && added.length > 1) {
    return {
      kind: "fit",
      points: added.map((photo) => ({ lat: photo.lat, lng: photo.lng })),
    };
  }
  const last = added[added.length - 1];
  return {
    kind: "center",
    point: { lat: last.lat, lng: last.lng },
    closeIn: !framed,
  };
}
