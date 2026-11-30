import assert from "node:assert/strict";
import { test } from "node:test";
import type { Work } from "../model/work.ts";
import {
  NEW_WORK,
  outcomes,
  resolveChoice,
  settle,
  startBatch,
} from "./presenter.ts";

const mine: Work[] = [
  { id: "a", artist: "최정윤", title: "A" },
  { id: "b", artist: "최정윤", title: "B" },
];

test("a remembered work is chosen while the member still has it", () => {
  assert.equal(resolveChoice(mine, "b"), "b");
  assert.equal(resolveChoice(mine, "gone"), "");
  assert.equal(resolveChoice(mine, ""), "");
});

test("the title field opens when asked for or when there is no work", () => {
  assert.equal(resolveChoice(mine, NEW_WORK), NEW_WORK);
  assert.equal(resolveChoice([], ""), NEW_WORK);
  assert.equal(resolveChoice([], "gone"), NEW_WORK);
});

test("a batch starts every file as working under its own key", () => {
  const batch = startBatch(["one.jpg", "two.jpg"], 7);
  assert.deepEqual(
    batch.map((item) => item.key),
    ["7-0", "7-1"],
  );
  assert.ok(batch.every((item) => item.state === "working"));
});

test("settling changes one row and leaves the rest", () => {
  const batch = startBatch(["one.jpg", "two.jpg"], 7);
  const settled = settle(batch, "7-1", outcomes.failed("위치 정보가 없습니다."));
  assert.equal(settled[0], batch[0]);
  assert.deepEqual(settled[1], {
    key: "7-1",
    label: "two.jpg",
    state: "failed",
    message: "위치 정보가 없습니다.",
  });
});
