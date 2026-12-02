import fs from 'node:fs';
import {sampleCharacterTimeline} from '../src/character-engine/CharacterAnimationEngine.tsx';
import {evaluateMotionSamples} from './motion-artifact-qa.mjs';

const frames=240;
const timeline=[{id:'qa-walk',action:'walk',startFrame:0,endFrame:frames,fromX:200,toX:620}];
const samples=[];
for(let frame=0;frame<frames;frame+=1){
 const state=sampleCharacterTimeline(timeline,frame,30,200);
 const pose=state.pose;
 samples.push({
  frame,
  leftFoot:{x:state.x+106+Math.max(-36,Math.min(36,pose.leftFootOffset)),y:-pose.lift,planted:pose.leftFootPlant>=0.5},
  rightFoot:{x:state.x+124+Math.max(-36,Math.min(36,pose.rightFootOffset)),y:-pose.lift,planted:pose.rightFootPlant>=0.5},
  joints:{leftHip:pose.leftLeg,leftKnee:pose.leftKnee,rightHip:pose.rightLeg,rightKnee:pose.rightKnee},
 });
}
const result=evaluateMotionSamples(samples,{maxPlantedFootDrift:2.25,maxJointJerk:1800});
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/character-motion-qa.json',JSON.stringify(result,null,2)+'\\n','utf8');
process.stdout.write(JSON.stringify(result,null,2)+'\\n');
if(!result.ok){process.stderr.write('[character-motion-sample-qa] BLOCKED: '+result.errors.join(' | ')+'\\n');process.exitCode=1;}
else process.stdout.write('[character-motion-sample-qa] PASS\\n');
