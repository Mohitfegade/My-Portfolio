import assert from "node:assert/strict";
import test from "node:test";
import { isReady, markReady, whenReady } from "../lib/readiness.ts";

test("isReady is false initially and true after markReady", () => {
  const key = "test:initial-ready";
  assert.equal(isReady(key), false);
  markReady(key);
  assert.equal(isReady(key), true);
  // Idempotent duplicate markReady should not throw
  markReady(key);
  assert.equal(isReady(key), true);
});

test("whenReady resolves immediately for empty or already-ready lists", async () => {
  const key = "test:already-ready";
  markReady(key);

  const start = Date.now();
  await whenReady([], 500);
  await whenReady([key], 500);
  const elapsed = Date.now() - start;

  assert.ok(elapsed < 100, `expected immediate resolve, got ${elapsed}ms`);
});

test("whenReady waits until all named flags are marked ready", async () => {
  const a = "test:all-a";
  const b = "test:all-b";
  let resolved = false;

  const p = whenReady([a, b], 2000).then(() => {
    resolved = true;
  });

  await new Promise((r) => setTimeout(r, 25));
  assert.equal(resolved, false);

  markReady(a);
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(resolved, false);

  markReady(b);
  await p;
  assert.equal(resolved, true);
});

test("whenReady resolves on timeout fallback and never hangs", async () => {
  const never = "test:never-marked";
  const start = Date.now();
  await whenReady([never], 80);
  const elapsed = Date.now() - start;

  assert.equal(isReady(never), false);
  assert.ok(elapsed >= 60, `expected wait near 80ms, got ${elapsed}ms`);
  assert.ok(elapsed < 500, `expected timely timeout, got ${elapsed}ms`);
});
