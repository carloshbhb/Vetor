import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateMotionClip, type MotionClip } from '../src/character-engine/cinematic-motion';

/**
 * Bridge the offline MoMask exporter into the Remotion motion contract.
 * Expected input is already converted from MoMask's native tensor/NPY output
 * by the offline inference runner; this script intentionally does not load weights.
 */
export function normalizeMoMaskExport(input: {
  fps:number;
  frames:Array<{joints:Record<string,number>}>;
  license:{code:string;weights:string;assets:string};
}):MotionClip{
 const clip:MotionClip={
  schemaVersion:1,source:'momask',fps:Number(input.fps),durationFrames:input.frames.length,
  joints:input.frames.map(frame=>({...frame.joints})),license:{...input.license},
 };
 validateMotionClip(clip);
 return clip;
}
function main(){
 const [inputPath,outputPath]=process.argv.slice(2);
 if(!inputPath||!outputPath)throw new Error('Usage: node --import tsx scripts/momask-motion-adapter.mjs <input.json> <output.json>');
 const raw=JSON.parse(fs.readFileSync(path.resolve(inputPath),'utf8'));
 const clip=normalizeMoMaskExport(raw);
 fs.mkdirSync(path.dirname(path.resolve(outputPath)),{recursive:true});
 fs.writeFileSync(path.resolve(outputPath),JSON.stringify(clip,null,2)+'\\n','utf8');
 process.stdout.write('[momask-adapter] normalized '+clip.durationFrames+' frames at '+clip.fps+'fps\\n');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{main();}catch(error){process.stderr.write('[momask-adapter] '+(error instanceof Error?error.message:String(error))+'\\n');process.exitCode=1;}}
