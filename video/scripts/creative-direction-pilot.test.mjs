import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planVetorSceneMixes } from './visual-sequence-planner.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(resolve(root, 'test-data/creative-direction-pilot.json'), 'utf8'));
assert.equal(config.scenes.length, 8);
assert.ok(config.hook && config.callToAction);
const referenceBuilt3DModel = {
  ...config.referenceBuilt3DModel,
  profile: 'redmi-pad-2-pro',
  reviewed: true,
  integrityVerified: true,
  sha256: 'a'.repeat(64),
  reviewedBy: 'automated test fixture',
  reviewedAt: '2026-11-30T20:00:00.000Z',
};
const directions = planVetorSceneMixes({
  scenes: config.scenes,
  title: config.title,
  category: config.category,
  hasProductGallery: config.productImages.length > 1,
  hasBroll: config.scenes.map((scene, index) => index === 2),
  referenceBuilt3DModel,
});
assert.equal(directions.length, config.scenes.length);
assert.ok(directions.every((d) => d.primaryTemplate && d.shotcraftRecipeId && d.renderPlan?.renderer));
assert.ok(new Set(directions.map((d) => d.primaryTemplate)).size >= 4);
assert.ok(new Set(directions.map((d) => d.shotcraftRecipeId)).size >= 4);
assert.ok(directions.every((d) => !d.renderPlan.usesTrueProductGeometry
  || d.renderPlan.productRepresentation === 'verified-gltf-model'));
assert.ok(directions.some((d) => d.renderPlan.usesReferenceBuiltProductGeometry
  && d.renderPlan.productRepresentation === 'reference-built-parametric-geometry'
  && d.renderPlan.modelAssetStatus === 'reference-built-reviewed'));
assert.equal(directions[2].renderPlan.hasMatchedBroll, true);
assert.equal(directions[2].assets.brollAvailable, true);
assert.ok(config.scenes[2].brollSourceUrl && config.brollManifest.licenseUrl);
assert.equal(config.scenes[2].brollLabel, 'CONTEXTO DE USO');
console.log(`[creative-direction-pilot] ${directions.length} scenes, ${new Set(directions.map((d) => d.primaryTemplate)).size} templates, ${new Set(directions.map((d) => d.shotcraftRecipeId)).size} Shotcraft recipes, reference 3D and contextual B-roll passed.`);
