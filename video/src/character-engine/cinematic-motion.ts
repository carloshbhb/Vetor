export type JointAngles = { hip: number; knee: number; ankle: number };
export type LocomotionPose = {
  leftLeg:number; rightLeg:number; leftKnee:number; rightKnee:number;
  leftArm:number; rightArm:number; leftElbow:number; rightElbow:number;
  torso:number; lift:number; leftFootPlant:number; rightFootPlant:number;
  leftFootOffset:number; rightFootOffset:number;
};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const fract=(v:number)=>v-Math.floor(v);
export const smoothstep=(v:number)=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
export const smootherstep=(v:number)=>{const t=clamp(v,0,1);return t*t*t*(t*(t*6-15)+10);};
/** Two-bone inverse kinematics in screen-space. */
export function solveTwoBoneIK(origin:{x:number;y:number},target:{x:number;y:number},upperLength:number,lowerLength:number,bendDirection:1|-1=1):JointAngles{
 if(![origin.x,origin.y,target.x,target.y,upperLength,lowerLength].every(Number.isFinite)||upperLength<=0||lowerLength<=0)throw new Error('IK requires finite coordinates and positive segment lengths.');
 const dx=target.x-origin.x,dy=target.y-origin.y,raw=Math.hypot(dx,dy);
 const d=clamp(raw||0.001,Math.abs(upperLength-lowerLength)+0.001,upperLength+lowerLength-0.001);
 const base=Math.atan2(dy,dx);
 const shoulder=Math.acos(clamp((upperLength**2+d**2-lowerLength**2)/(2*upperLength*d),-1,1));
 const knee=Math.acos(clamp((upperLength**2+lowerLength**2-d**2)/(2*upperLength*lowerLength),-1,1));
 return {hip:(base-bendDirection*shoulder)*180/Math.PI,knee:bendDirection*(Math.PI-knee)*180/Math.PI,ankle:0};
}
/** Gait phase follows root travel; stance/swing are explicit for foot locking. */
export function sampleLocomotionPose(action:'walk'|'run',traveledPixels:number,direction:1|-1=1):LocomotionPose{
 const run=action==='run',stride=run?100:60,phase=fract(Math.abs(traveledPixels)/stride),stanceRatio=run?0.34:0.6;
 const foot=(p:number)=>{const stance=p<stanceRatio,swing=stance?0:(p-stanceRatio)/(1-stanceRatio);return{
  plant:stance?1:0,lift:stance?0:Math.sin(swing*Math.PI)*(run?15:0),
  knee:stance?Math.sin(p/stanceRatio*Math.PI)*(run?8:5):Math.sin(swing*Math.PI)*(run?48:26),
  hip:Math.sin(p*Math.PI*2)*(run?34:22)};};
 const l=foot(phase),r=foot(fract(phase+0.5)),sign=direction<0?-1:1;
 return {leftLeg:l.hip*sign,rightLeg:r.hip*sign,leftKnee:l.knee,rightKnee:r.knee,
  leftArm:(run?36:20)-l.hip*.58,rightArm:-(run?36:20)-r.hip*.58,leftElbow:8+Math.max(0,-l.hip)*.2,
  rightElbow:-8+Math.max(0,r.hip)*.2,torso:run?-7+Math.sin(phase*Math.PI*4)*1.8:Math.sin(phase*Math.PI*4)*1.2,
  lift:l.plant||r.plant?0:Math.max(l.lift,r.lift),leftFootPlant:l.plant,rightFootPlant:r.plant,
  leftFootOffset:l.plant?-phase*stride:0,rightFootOffset:r.plant?-fract(phase+0.5)*stride:0};
}
export type CinematicShot='locked'|'dolly-in'|'tracking'|'orbit'|'crane'|'whip-pan';
export type CameraFrame={x:number;y:number;scale:number;rotate:number;blur:number};
/** Deterministic camera paths sampled from normalized shot progress. */
export function sampleCinematicCamera(shot:CinematicShot,progress:number,intensity=1):CameraFrame{
 const t=smootherstep(progress),p=clamp(intensity,.25,1.5);
 switch(shot){
 case 'dolly-in':return{x:0,y:8*t,scale:1+.14*t*p,rotate:0,blur:0};
 case 'tracking':return{x:-72*t*p,y:0,scale:1.035,rotate:0,blur:0};
 case 'orbit':return{x:Math.sin(t*Math.PI*2)*22*p,y:4-8*t,scale:1.06,rotate:Math.sin(t*Math.PI*2)*1.4,blur:0};
 case 'crane':return{x:0,y:-82*t*p,scale:1+.04*t,rotate:0,blur:0};
 case 'whip-pan':{const decay=Math.exp(-t*6),sweep=Math.sin(t*11)*decay,impulse=Math.exp(-Math.pow((t-.12)/.07,2));return{x:sweep*110*p,y:0,scale:1.02,rotate:sweep*1.4*p,blur:impulse*1.8*p};}
 default:return{x:0,y:0,scale:1,rotate:0,blur:0};
 }
}
export type MotionClip={schemaVersion:1;source:'momask'|'mediapipe'|'hand-authored';fps:number;durationFrames:number;joints:Array<Record<string,number>>;license:{code:string;weights:string;assets:string}};
/** Offline MoMask/MediaPipe clip contract; model weights are never fetched by Remotion. */
export function validateMotionClip(clip:MotionClip):void{
 if(!clip||clip.schemaVersion!==1||!['momask','mediapipe','hand-authored'].includes(clip.source))throw new Error('Unsupported motion clip schema or source.');
 if(!Number.isFinite(clip.fps)||clip.fps<1||clip.fps>120||!Number.isInteger(clip.durationFrames)||clip.durationFrames<2||!Array.isArray(clip.joints)||clip.joints.length!==clip.durationFrames)throw new Error('Motion clip timing and joint sample count are inconsistent.');
 for(const [i,s] of clip.joints.entries())if(!s||Object.values(s).some(v=>!Number.isFinite(v)))throw new Error('Motion clip has invalid joint values at frame '+i+'.');
 if(!clip.license?.code||!clip.license?.weights||!clip.license?.assets)throw new Error('Motion clip needs separate code, model-weight and asset license records.');
}
