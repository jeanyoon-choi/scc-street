import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cleanName,
  decodePhotoId,
  encodePhotoId,
  idFromPhotoKey,
  mediaKey,
  photoKey,
  toPhoto,
} from "./photo.ts";

const fields = {
  takenAt: new Date("2026-11-30T05:20:05.123Z"),
  lat: 37.5512344,
  lng: 126.9881226,
  name: "최정윤",
  workId: "brain-rot",
};

test("a photo id survives the round trip through its file name", () => {
  const id = encodePhotoId(fields, "k3f9ab");
  assert.equal(
    id,
    "20261130T052005Z_37.551234_126.988123_k3f9ab_최정윤_brain-rot",
  );
  assert.deepEqual(decodePhotoId(id), {
    id,
    takenAt: "2026-11-30T05:20:05Z",
    lat: 37.551234,
    lng: 126.988123,
    name: "최정윤",
    workId: "brain-rot",
  });
  assert.equal(idFromPhotoKey(photoKey(id)), id);
});

test("photos stored before works existed still decode", () => {
  const named = decodePhotoId("20261130T052005Z_37.5_126.9_k3f9ab_지윤");
  assert.equal(named?.name, "지윤");
  assert.equal(named?.workId, "");

  const unnamed = decodePhotoId("20261130T052005Z_37.5_126.9_k3f9ab_");
  assert.equal(unnamed?.name, "");
  assert.equal(unnamed?.workId, "");

  const underscored = decodePhotoId("20261130T052005Z_37.5_126.9_k3f9ab_a_b_c");
  assert.equal(underscored?.name, "a_b_c");
  assert.equal(underscored?.workId, "");
});

test("southern and western positions keep their sign", () => {
  const id = encodePhotoId({ ...fields, lat: -33.86, lng: -70.65 }, "aaaaaa");
  const decoded = decodePhotoId(id);
  assert.equal(decoded?.lat, -33.86);
  assert.equal(decoded?.lng, -70.65);
});

test("file names that are not photos are refused", () => {
  assert.equal(decodePhotoId("notes"), null);
  assert.equal(decodePhotoId("20261330T052005Z_37.5_126.9_k3f9ab_"), null);
  assert.equal(decodePhotoId("20261130T052005Z_97.5_126.9_k3f9ab_"), null);
  assert.equal(decodePhotoId("20261130T052005Z_37.5_126.9_../x_"), null);
  assert.equal(idFromPhotoKey("thumbs/a.webp"), null);
});

test("names lose separators and path characters and are capped", () => {
  assert.equal(cleanName("  a/b\\c_d\n "), "abcd");
  assert.equal(Array.from(cleanName("가".repeat(40))).length, 24);
});

test("addresses are on the site's own origin and escape the name", () => {
  const id = encodePhotoId(fields, "k3f9ab");
  const photo = toPhoto(id);
  assert.equal(photo?.url, `/media/photos/${encodeURIComponent(id)}.webp`);
  assert.equal(photo?.thumbUrl, `/media/thumbs/${encodeURIComponent(id)}.webp`);
});

test("a media address resolves only to a stored photo's key", () => {
  const id = encodePhotoId(fields, "k3f9ab");
  assert.equal(mediaKey("photos", `${id}.webp`), `photos/${id}.webp`);
  assert.equal(mediaKey("thumbs", `${id}.webp`), `thumbs/${id}.webp`);
  assert.equal(mediaKey("works", `${id}.webp`), null);
  assert.equal(mediaKey("photos", `${id}.jpg`), null);
  assert.equal(mediaKey("photos", "notes.webp"), null);
});
