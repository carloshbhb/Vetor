import assert from "node:assert/strict";
import {
  getQueueApiMaxAttempts,
  getQueueApiRetryDelayMs,
  isRetryableQueueApiFailure,
} from "./queue-api-retry.mjs";

assert.equal(getQueueApiMaxAttempts("update"), 3);
assert.equal(getQueueApiMaxAttempts("get"), 1);
assert.equal(getQueueApiMaxAttempts("claim"), 1);
assert.equal(getQueueApiMaxAttempts("queueFromSocialList"), 1);

assert.equal(isRetryableQueueApiFailure("update", { errorName: "TimeoutError" }), true);
assert.equal(isRetryableQueueApiFailure("update", { errorName: "AbortError" }), true);
assert.equal(isRetryableQueueApiFailure("update", { errorName: "TypeError" }), true);
assert.equal(isRetryableQueueApiFailure("update", { status: 408 }), true);
assert.equal(isRetryableQueueApiFailure("update", { status: 429 }), true);
assert.equal(isRetryableQueueApiFailure("update", { status: 502 }), true);
assert.equal(isRetryableQueueApiFailure("update", { status: 503 }), true);
assert.equal(isRetryableQueueApiFailure("update", { status: 401 }), false);
assert.equal(isRetryableQueueApiFailure("update", { status: 400 }), false);
assert.equal(isRetryableQueueApiFailure("claim", { errorName: "TimeoutError" }), false);
assert.equal(isRetryableQueueApiFailure("queueFromSocialList", { status: 502 }), false);
assert.equal(isRetryableQueueApiFailure("uploadVideo", { errorName: "TypeError" }), false);

assert.equal(getQueueApiRetryDelayMs(1), 500);
assert.equal(getQueueApiRetryDelayMs(2), 1_500);

console.log("queue API retry policy tests passed");
