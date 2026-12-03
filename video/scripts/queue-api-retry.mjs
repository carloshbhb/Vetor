const RETRYABLE_QUEUE_ACTIONS = new Set(["update"]);

export function getQueueApiMaxAttempts(action) {
  return RETRYABLE_QUEUE_ACTIONS.has(String(action)) ? 3 : 1;
}

export function isRetryableQueueApiFailure(action, failure = {}) {
  if (!RETRYABLE_QUEUE_ACTIONS.has(String(action))) return false;

  const status = Number(failure.status) || 0;
  if (status === 408 || status === 429 || (status >= 500 && status <= 599)) return true;

  const errorName = String(failure.errorName || "");
  return errorName === "AbortError" || errorName === "TimeoutError" || errorName === "TypeError";
}

export function getQueueApiRetryDelayMs(attempt) {
  return attempt <= 1 ? 500 : 1_500;
}
