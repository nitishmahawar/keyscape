import test from "node:test";
import assert from "node:assert/strict";
import { session, update, stats } from "../app/session.ts";

test("Correcting a mistake leaves it in accuracy", () => {
  let s = session("cat");
  for (const [now, key] of ["c", "x", "Backspace", "a", "t"].entries())
    s = update(s, { now, key });
  assert.equal(s.done, true);
  assert.equal(s.typed, "cat");
  assert.equal(s.errors, 1);
  assert.equal(stats(s).accuracy, 75);
  assert.equal(stats(s).consistency, "Not enough data");
  assert.equal(update(s, { now: 500, key: "!" }), s);
});
test("Timer begins on first character and ends at deadline even with late timer callbacks", () => {
  let s = session("a".repeat(200), 30, true);
  assert.equal(update(s, { now: 1, key: "Backspace" }), s);
  assert.equal(update(s, { now: 2 }), s);
  for (let i = 0; i < 125; i++) s = update(s, { now: 500 + i * 240, key: "a" });
  s = update(s, { now: 30510, key: "a" });
  assert.equal(s.elapsed, 30000);
  assert.equal(s.typed.length, 125);
  assert.equal(stats(s).wpm, 50);
  assert.equal(s.done, true);
  const fresh = session("test");
  assert.deepEqual(update(s, { reset: fresh }), fresh);
});
test("Continuous words, passage completion and very short tests", () => {
  const words = update(session("a", 0, true), { key: "a", now: 0, extra: "b" });
  assert.equal(words.done, false);
  assert.equal(words.target, "a b");
  const quick = update(session("b"), { key: "b", now: 0 });
  assert.equal(quick.done, true);
  assert.ok(Number.isFinite(stats(quick).wpm));
});
test("Consistent pace across two completed intervals", () => {
  let s = session("ab", 10, true);
  s = update(s, { now: 0, key: "a" });
  s = update(s, { now: 5001, key: "b" });
  assert.equal(stats(update(s, { now: 10000 })).consistency, "100%");
});
