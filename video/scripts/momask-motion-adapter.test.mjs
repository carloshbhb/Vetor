import assert from 'node:assert/strict';
import {normalizeMoMaskExport} from './momask-motion-adapter.mjs';
const clip=normalizeMoMaskExport({fps:30,frames:[{joints:{hip:0,knee:12}},{joints:{hip:4,knee:18}}],license:{code:'MIT',weights:'reviewed-license',assets:'original-export'}});
assert.equal(clip.source,'momask');assert.equal(clip.durationFrames,2);assert.equal(clip.joints[1].knee,18);
assert.throws(()=>normalizeMoMaskExport({fps:30,frames:[{joints:{hip:0}},{joints:{hip:1}}],license:{code:'MIT',weights:'',assets:'original'}}),/license/);
console.log('[momask-adapter] offline export normalization passed');
