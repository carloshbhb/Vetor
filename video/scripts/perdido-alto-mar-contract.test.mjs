import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const storyPath = path.join(process.cwd(), 'pilots', 'perdido-alto-mar-lucas.json');
const story = JSON.parse(readFileSync(storyPath, 'utf8'));
assert.equal(story.language, 'pt-BR');
assert.equal(story.fps, 30);
assert.equal(story.sceneDurationSeconds, 5);
assert.equal(story.titleCardDurationSeconds, 2);
assert.equal(story.finalDurationSeconds, 47);
assert.equal(story.scenes.length, 9);
assert.equal(story.character.name, 'Lucas');
assert.match(story.character.referenceDescription, /cabelo castanho/);
assert.match(story.character.referenceDescription, /camisa azul-clara/);

for (const scene of story.scenes) {
  const words = scene.narration.trim().split(/\s+/u).filter(Boolean).length;
  assert.ok(words >= 10 && words <= 12, scene.id + ' precisa ter de 10 a 12 palavras; recebeu ' + words);
  assert.ok(scene.visualCue.length > 20, scene.id + ' precisa de uma direção visual específica.');
}
assert.ok(story.safety.some((item) => item.includes('água do mar')));
assert.ok(story.safety.some((item) => item.includes('urina')));
console.log('Roteiro pt-BR, identidade de Lucas, 9 cenas e duração de 47s validados.');
