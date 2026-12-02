import assert from 'node:assert/strict';
import {
  INVESTIGATIVE_STICKMAN_SCENES,
  resolveInvestigativeScenes,
  type InvestigativeStickmanScene,
} from './investigative-stickman-scenes';

// Defaults: sem props, o piloto mantém as 6 cenas Learjet originais.
// deepStrictEqual: resolve devolve uma cópia (isolamento contra mutação do chamador);
// o contrato é de conteúdo, não de identidade de referência.
const defaults = resolveInvestigativeScenes({});
assert.deepStrictEqual(defaults, INVESTIGATIVE_STICKMAN_SCENES);
assert.equal(defaults.length, 6);
assert.equal(defaults[0].id, 'opening');
assert.equal(defaults[5].id, 'closing');

// Props explícitas vencem os defaults.
const custom: InvestigativeStickmanScene[] = [
  {
    id: 'custom-1',
    title: 'Título customizado',
    chapter: '01 / TESTE',
    subtitle: 'Substitui o conteúdo hardcoded.',
    costume: 'shirt',
    mood: 'curious',
    action: 'point',
    background: 'night',
    visual: 'crash',
  },
];
assert.equal(resolveInvestigativeScenes({ scenes: custom }), custom);

// Lista vazia cai nos defaults (não gera piloto sem cenas).
assert.deepStrictEqual(resolveInvestigativeScenes({ scenes: [] }), INVESTIGATIVE_STICKMAN_SCENES);

// Não-array é ignorado com segurança.
assert.deepStrictEqual(resolveInvestigativeScenes({ scenes: 'nope' as unknown as InvestigativeStickmanScene[] }), INVESTIGATIVE_STICKMAN_SCENES);

console.log('[investigative-stickman-scenes] defaults and props override passed.');
