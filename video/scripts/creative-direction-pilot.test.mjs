import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planVetorSceneMixes } from './visual-sequence-planner.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(resolve(root, 'test-data/creative-direction-pilot.json'), 'utf8'));
assert.equal(config.scenes.length, 8);
assert.ok(config.hook && config.callToAction);
const directions = planVetorSceneMixes({
  scenes: config.scenes,
  title: config.title,
  category: config.category,
  hasProductGallery: config.productImages.length > 1,
  hasBroll: config.scenes.map(() => false),
});
assert.equal(directions.length, config.scenes.length);
assert.ok(directions.every((d) => d.primaryTemplate && d.shotcraftRecipeId && d.renderPlan?.renderer));
assert.ok(new Set(directions.map((d) => d.primaryTemplate)).size >= 4);
assert.ok(new Set(directions.map((d) => d.shotcraftRecipeId)).size >= 4);
assert.ok(directions.every((d) => !d.renderPlan.usesTrueProductGeometry
  || d.renderPlan.productRepresentation === 'verified-gltf-model'));
console.log(`[creative-direction-pilot] ${directions.length} scenes, ${new Set(directions.map((d) => d.primaryTemplate)).size} templates and ${new Set(directions.map((d) => d.shotcraftRecipeId)).size} Shotcraft recipes passed.`);
