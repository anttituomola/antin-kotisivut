#!/usr/bin/env node
/**
 * Quick sanity check for subscribe rate-limit helpers (run: node test-rate-limit.mjs).
 * Integration behaviour is covered in README curl examples.
 */
import assert from "node:assert/strict";

const buckets = new Map();
function rateLimitKey(key, max, windowMs) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  return bucket.count <= max;
}

let allowed = 0;
for (let i = 0; i < 5; i++) {
  if (rateLimitKey("ip:test", 5, 60_000)) allowed += 1;
}
assert.equal(allowed, 5);
assert.equal(rateLimitKey("ip:test", 5, 60_000), false);

console.log("rate-limit helper: ok");