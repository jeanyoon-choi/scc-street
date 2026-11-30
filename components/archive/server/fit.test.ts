import assert from "node:assert/strict";
import { test } from "node:test";
import { fitUnder } from "./fit.ts";

const sized = (sizes: Record<string, number>) => {
  const tried: string[] = [];
  const encode = async (step: string) => {
    tried.push(step);
    return new Uint8Array(sizes[step]);
  };
  return { tried, encode };
};

test("the first setting that fits is used and later ones are not tried", async () => {
  const { tried, encode } = sized({ a: 1500, b: 900, c: 400 });
  const result = await fitUnder(1000, ["a", "b", "c"], encode);
  assert.equal(result.step, "b");
  assert.equal(result.bytes.length, 900);
  assert.equal(result.fits, true);
  assert.deepEqual(tried, ["a", "b"]);
});

test("a photo already under the limit keeps the best setting", async () => {
  const { tried, encode } = sized({ a: 200, b: 100 });
  const result = await fitUnder(1000, ["a", "b"], encode);
  assert.equal(result.step, "a");
  assert.deepEqual(tried, ["a"]);
});

test("when nothing fits the smallest result is returned and flagged", async () => {
  const { encode } = sized({ a: 3000, b: 1200, c: 1800 });
  const result = await fitUnder(1000, ["a", "b", "c"], encode);
  assert.equal(result.step, "b");
  assert.equal(result.fits, false);
});
