import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function evaluateMotionSamples(samples,{maxPlantedFootDrift=2.25,maxJointJerk=1800}={}){
 const errors=[],warnings=[];
 if(!Array.isArray(samples)||samples.length<3)throw new Error('Motion QA needs at least three ordered pose samples.');
 const ordered=[...samples].sort((a,b)=>a.frame-b.frame);
 for(let i=1;i<ordered.length;i++){
  if(!Number.isFinite(ordered[i].frame)||ordered[i].frame<=ordered[i-1].frame)errors.push('Frame indexes must be strictly increasing.');
  for(const side of ['left','right']){
   const prev=ordered[i-1][side+'Foot'],cur=ordered[i][side+'Foot'];
   if(prev?.planted===true&&cur?.planted===true){
    const drift=Math.hypot(cur.x-prev.x,cur.y-prev.y);
    if(drift>maxPlantedFootDrift)errors.push(side+' foot drifted '+drift.toFixed(2)+'px while planted between frames '+ordered[i-1].frame+' and '+ordered[i].frame+'.');
   }
  }
 }
 const jointNames=[...new Set(ordered.flatMap(s=>Object.keys(s.joints||{})))];
 let peakJerk=0;
 for(const name of jointNames){
  for(let i=2;i<ordered.length;i++){
   const a=ordered[i-2].joints?.[name],b=ordered[i-1].joints?.[name],c=ordered[i].joints?.[name];
   if([a,b,c].every(Number.isFinite)){
    const jerk=Math.abs(c-2*b+a);
    peakJerk=Math.max(peakJerk,jerk);
   }
  }
 }
 if(peakJerk>maxJointJerk)warnings.push('Joint acceleration discontinuity is high (peak second difference '+peakJerk.toFixed(1)+'). Review anticipation, easing and recovery.');
 const shotIds=ordered.map(s=>s.shot).filter(Boolean);
 const distinctShots=new Set(shotIds).size;
 if(shotIds.length>=4&&distinctShots/shotIds.length<0.5)warnings.push('Camera shot vocabulary repeats too frequently.');
 return {ok:errors.length===0,errors,warnings,sampleCount:ordered.length,peakJointJerk:Number(peakJerk.toFixed(2)),distinctShots};
}
function main(){
 const file=process.argv[2];
 if(!file)throw new Error('Usage: node motion-artifact-qa.mjs <motion-samples.json>');
 const result=evaluateMotionSamples(JSON.parse(fs.readFileSync(path.resolve(file),'utf8')));
 process.stdout.write(JSON.stringify(result,null,2)+'\\n');
 if(!result.ok){process.stderr.write('[motion-artifact-qa] BLOCKED\\n');process.exitCode=1;}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{main();}catch(e){process.stderr.write('[motion-artifact-qa] '+(e instanceof Error?e.message:String(e))+'\\n');process.exitCode=1;}}
