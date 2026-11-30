import assert from "node:assert/strict";
import { test } from "node:test";
import type { Photo } from "../model/photo.ts";
import { diffPins, frame } from "./presenter.ts";

const photo = (id: string, lat = 37.5, lng = 127): Photo => ({
  id,
  lat,
  lng,
  takenAt: "2026-11-30T05:20:05Z",
  name: "",
  workId: "",
  url: "",
  thumbUrl: "",
});

test("pins follow the photo list", () => {
  const { removed, added } = diffPins(["a", "b"], [photo("b"), photo("c")]);
  assert.deepEqual(removed, ["a"]);
  assert.deepEqual(
    added.map((item) => item.id),
    ["c"],
  );
});

test("nothing added leaves the map where it is", () => {
  assert.equal(frame([], false), null);
});

test("the first several pins are fitted", () => {
  assert.deepEqual(frame([photo("a", 1, 2), photo("b", 3, 4)], false), {
    kind: "fit",
    points: [
      { lat: 1, lng: 2 },
      { lat: 3, lng: 4 },
    ],
  });
});

test("a first single pin is centred close in", () => {
  assert.deepEqual(frame([photo("a", 1, 2)], false), {
    kind: "center",
    point: { lat: 1, lng: 2 },
    closeIn: true,
  });
});

test("later pins recentre on the newest without zooming", () => {
  assert.deepEqual(frame([photo("a", 1, 2), photo("b", 3, 4)], true), {
    kind: "center",
    point: { lat: 3, lng: 4 },
    closeIn: false,
  });
});
