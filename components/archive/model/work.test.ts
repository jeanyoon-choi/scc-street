import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cleanTitle,
  isWorkId,
  mergeWorks,
  SEED_WORKS,
  titleOfWork,
  workFromKey,
  workKey,
  worksOf,
  type Work,
} from "./work.ts";

const added: Work = { id: "k3f9ab", artist: "김정훈", title: "어떤_작품 2" };

test("a work survives the round trip through its file name", () => {
  assert.equal(workKey(added), "works/k3f9ab_김정훈_어떤_작품 2");
  assert.deepEqual(workFromKey(workKey(added)), added);
});

test("file names that are not works are refused", () => {
  assert.equal(workFromKey("photos/k3f9ab_김정훈_제목"), null);
  assert.equal(workFromKey("works/k3f9ab_모르는사람_제목"), null);
  assert.equal(workFromKey("works/K3F9AB_김정훈_제목"), null);
  assert.equal(workFromKey("works/k3f9ab_김정훈_"), null);
});

test("known works come first and an id appears once", () => {
  const merged = mergeWorks([added, { ...added }, { ...SEED_WORKS[0] }]);
  assert.equal(merged.length, SEED_WORKS.length + 1);
  assert.deepEqual(merged[0], SEED_WORKS[0]);
  assert.deepEqual(merged.at(-1), added);
});

test("known work ids are valid and unique", () => {
  const ids = SEED_WORKS.map((work) => work.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(isWorkId));
});

test("titles lose path characters and are capped", () => {
  assert.equal(cleanTitle("  a/b\\c\n "), "abc");
  assert.equal(Array.from(cleanTitle("가".repeat(80))).length, 60);
});

test("works are looked up by member and by id", () => {
  const all = mergeWorks([added]);
  assert.deepEqual(worksOf(all, "김정훈"), [added]);
  assert.equal(worksOf(all, "최정윤").length, SEED_WORKS.length);
  assert.equal(titleOfWork(all, "k3f9ab"), "어떤_작품 2");
  assert.equal(titleOfWork(all, "missing"), "");
});
