import assert from 'node:assert/strict';
import { LEMO_STYLE_CATALOG } from '../../scripts/lemo-style-catalog.mjs';
import {
  NEUTRAL_LEMO_THEME,
  lemoTreatmentForFamily,
  resolveLemoTheme,
} from './lemo-theme';

// Neutralidade: todos os campos null e tratamento 'none' (zero regressão).
assert.deepStrictEqual(NEUTRAL_LEMO_THEME, {
  styleId: null,
  styleName: null,
  family: null,
  accent: null,
  background: null,
  treatment: 'none',
});

// Sem id, id vazio ou id desconhecido → tema neutro exato.
// Sem a checagem de normalizeLemoStyleId, resolveLemoStyle cairia em glass-product.
assert.deepStrictEqual(resolveLemoTheme(undefined), NEUTRAL_LEMO_THEME);
assert.deepStrictEqual(resolveLemoTheme(''), NEUTRAL_LEMO_THEME);
assert.deepStrictEqual(resolveLemoTheme('no-such-style'), NEUTRAL_LEMO_THEME);

// Estilo válido → tema completo do catálogo com tratamento da família.
assert.deepStrictEqual(resolveLemoTheme('ukiyoe'), {
  styleId: 'ukiyoe',
  styleName: 'Ukiyo-e',
  family: 'craft',
  accent: '#D96C4B',
  background: '#201B20',
  treatment: 'grain',
});

assert.deepStrictEqual(resolveLemoTheme('neon-tubes'), {
  styleId: 'neon-tubes',
  styleName: 'Neon Tubes',
  family: 'neon',
  accent: '#A78BFA',
  background: '#080B1A',
  treatment: 'glow',
});

assert.deepStrictEqual(resolveLemoTheme('dataviz'), {
  styleId: 'dataviz',
  styleName: 'Data Storytelling',
  family: 'dataviz',
  accent: '#63A6FF',
  background: '#0B1322',
  treatment: 'grid',
});

// Alias do catálogo resolve para o mesmo tema do id canônico.
assert.deepStrictEqual(resolveLemoTheme('ukiyo-e'), resolveLemoTheme('ukiyoe'));

// Tratamento por família: mapa fixado + fallback 'none' para família desconhecida.
assert.equal(lemoTreatmentForFamily('evidence'), 'stamp');
assert.equal(lemoTreatmentForFamily('made-up'), 'none');

// Nenhuma família presente no catálogo pode cair em 'none'.
for (const family of new Set(LEMO_STYLE_CATALOG.map((style) => style.family))) {
  assert.notEqual(lemoTreatmentForFamily(family), 'none', `família sem tratamento: ${family}`);
}

console.log('[lemo-theme] neutral theme, valid styles, alias and family treatments passed.');
