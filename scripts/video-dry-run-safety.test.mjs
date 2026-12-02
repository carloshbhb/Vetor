import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync("video/scripts/process-video.mjs", "utf8");
const workflow = readFileSync(".github/workflows/queue-linked-video-dry-run.yml", "utf8");

assert.match(worker, /if \(process\.env\.DRY_RUN === 'true'\)/);
assert.match(worker, /status: 'pending',[\s\S]{0,120}error_message: null,[\s\S]{0,120}publish_at: null/);
assert.match(worker, /\[DRY_RUN_RENDER_CONFIRMED\]/);
assert.match(worker, /\[DRY_RUN_COMPLETED\]/);
assert.match(worker, /if \(dryRun && \(!manualRun \|\| !videoId\)\)/);
assert.match(worker, /if \(!dryRun\) \{[\s\S]*?verifyYouTubeOAuth\(\)/);

const dryRunIndex = worker.indexOf("if (process.env.DRY_RUN === 'true')");
const uploadIndex = worker.indexOf("uploadToYouTube(videoPath", dryRunIndex);
assert.ok(dryRunIndex > -1 && uploadIndex > dryRunIndex, "dry-run branch must execute before the YouTube upload call");
const branch = worker.slice(dryRunIndex, uploadIndex);
assert.doesNotMatch(branch, /uploadToYouTube\s*\(/, "dry-run branch must not call the YouTube upload helper");
assert.match(workflow, /workflow_dispatch:/);
assert.match(workflow, /DRY_RUN: "true"/);
assert.match(workflow, /MANUAL_RUN: "true"/);
assert.match(workflow, /MAX_VIDEOS: "1"/);
assert.match(workflow, /deploymentCommit == \$sha/);
assert.match(workflow, /queue-linked-dry-run-/);
assert.doesNotMatch(workflow, /youtube\.com\/watch|youtu\.be\//, "dry-run workflow must not verify or publish a YouTube URL");

console.log("Queue-linked dry-run safety contract passed.");
