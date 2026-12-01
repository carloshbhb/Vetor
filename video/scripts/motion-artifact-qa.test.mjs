import assert from 'node:assert/strict';
import {evaluateMotionSamples} from './motion-artifact-qa.mjs';
const clean=[
 {frame:0,leftFoot:{x:10,y:0,planted:true},rightFoot:{x:0,y:0,planted:false},joints:{hip:0},shot:'wide'},
 {frame:1,leftFoot:{x:10.5,y:0,planted:true},rightFoot:{x:2,y:0,planted:false},joints:{hip:2},shot:'medium'},
 {frame:2,leftFoot:{x:11,y:0,planted:true},rightFoot:{x:4,y:0,planted:false},joints:{hip:4},shot:'close'},
 {frame:3,leftFoot:{x:11.4,y:0,planted:true},rightFoot:{x:6,y:0,planted:false},joints:{hip:6},shot:'orbit'},
];
assert.equal(evaluateMotionSamples(clean).ok,true);
const sliding=clean.map(x=>({...x,leftFoot:{...x.leftFoot,x:x.leftFoot.x*10}}));
assert.equal(evaluateMotionSamples(sliding).ok,false,'planted foot drift must block');
const repetitive=clean.map(x=>({...x,shot:'wide'}));
assert.ok(evaluateMotionSamples(repetitive).warnings.some(x=>x.includes('repeats')));
console.log('[motion-artifact-qa] foot plant, joint continuity and camera diversity passed');
