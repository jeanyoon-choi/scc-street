import assert from "node:assert/strict";
import { test } from "node:test";
import { inPool } from "./pool.ts";

test("every item is worked once and never more than the limit at a time", async () => {
  let running = 0;
  let peak = 0;
  const done: number[] = [];
  await inPool([0, 1, 2, 3, 4, 5, 6], 3, async (item) => {
    running += 1;
    peak = Math.max(peak, running);
    await new Promise((resolve) => setTimeout(resolve, 5));
    running -= 1;
    done.push(item);
  });
  assert.equal(peak, 3);
  assert.deepEqual(
    done.toSorted((a, b) => a - b),
    [0, 1, 2, 3, 4, 5, 6],
  );
});

test("an empty list finishes at once", async () => {
  await inPool([], 3, async () => assert.fail("no work expected"));
});
