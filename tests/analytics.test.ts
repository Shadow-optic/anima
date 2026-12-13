import { test } from "node:test";
import assert from "node:assert/strict";
import { analyticsEnabled, nextVisit, track } from "../lib/analytics";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

test("first load is visit 1, day 0", () => {
  const v = nextVisit(1_000_000, { first: null, visits: 0, last: null });
  assert.equal(v.visits, 1);
  assert.equal(v.isNewVisit, true);
  assert.equal(v.daysSinceFirst, 0);
  assert.equal(v.first, 1_000_000);
});

test("reload within 30 minutes is the same visit", () => {
  const v = nextVisit(10 * 60_000, { first: 0, visits: 1, last: 0 });
  assert.equal(v.isNewVisit, false);
  assert.equal(v.visits, 1);
});

test("coming back days later counts as a returning visit", () => {
  const v = nextVisit(9 * DAY + HOUR, { first: 0, visits: 3, last: 2 * DAY });
  assert.equal(v.isNewVisit, true);
  assert.equal(v.visits, 4);
  assert.equal(v.daysSinceFirst, 9);
  assert.equal(v.first, 0);
});

test("without a key, tracking is off and sends nothing", () => {
  assert.equal(analyticsEnabled, false);
  let called = false;
  const original = globalThis.fetch;
  globalThis.fetch = (async () => {
    called = true;
    return new Response();
  }) as typeof fetch;
  try {
    track("meal_logged");
  } finally {
    globalThis.fetch = original;
  }
  assert.equal(called, false);
});
