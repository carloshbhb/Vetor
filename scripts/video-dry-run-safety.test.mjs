import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync("video/scripts/process-video.mjs", "utf8");
const workflow = readFileSync(".github/workflows/queue-linked-video-dry-run.yml", "utf8");

assert.match(worker, /if \(process\.env\.DRY_RUN === 'true'\)/);
assert.match(worker, /status: 'pending',[\s\S]{0,120}error_message: null,[\s\S]{0,120}publish_at: null,[\s\S]{0,120}publication_mode: originalPublicationMode/);\nassert.match(worker, /DRY_RUN_ORIGINAL_PUBLICATION_MODE/);\nassert.match(worker, /publication_mode: dryRunOriginalMode/);\nassert.match(workflow, /DRY_RUN_ORIGINAL_PUBLICATION_MODE: \\$\\{\\{ steps\\.verify_queue\\.outputs\\.publication_mode \\}\\}/);\nassert.match(workflow, /publication_mode=\\$original_mode/);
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
// These URL strings are deliberately present only in a negative log guard:
// their presence causes the workflow to fail if an upload somehow occurs.
assert.match(workflow, /grep -Fq "youtube\.com\/watch"/);
assert.match(workflow, /grep -Fq "youtu\.be\//);
assert.doesNotMatch(workflow, /uploadToYouTube\s*\(/, "workflow must not invoke the YouTube upload helper");

console.log("Queue-linked dry-run safety contract passed.");
