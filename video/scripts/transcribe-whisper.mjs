/**
 * Word-level audio/video transcription using @remotion/install-whisper-cpp + @remotion/captions
 * (pattern from remotion-dev/template-tiktok & remotion-dev/template-audiogram).
 *
 * Usage:
 *   node scripts/transcribe-whisper.mjs <input-audio-or-video> [output-json]
 */
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import {
  downloadWhisperModel,
  installWhisperCpp,
  toCaptions,
  transcribe,
} from "@remotion/install-whisper-cpp";

const WHISPER_DIR = path.resolve(process.cwd(), ".whisper");
const WHISPER_VERSION = "1.5.5";
const WHISPER_MODEL = process.env.WHISPER_MODEL || "medium";

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error("Uso: node scripts/transcribe-whisper.mjs <arquivo-audio-ou-video> [saida.json]");
    process.exit(1);
  }
  const outputPath = process.argv[3] || inputPath.replace(/\.[^.]+$/, ".captions.json");
  const wavPath = path.join(WHISPER_DIR, "tmp-16khz.wav");

  fs.mkdirSync(WHISPER_DIR, { recursive: true });
  await installWhisperCpp({ to: WHISPER_DIR, version: WHISPER_VERSION });
  await downloadWhisperModel({ folder: WHISPER_DIR, model: WHISPER_MODEL });

  // Whisper.cpp requires 16kHz mono PCM WAV.
  execFileSync("ffmpeg", ["-y", "-i", inputPath, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wavPath], {
    stdio: "inherit",
  });

  const whisperOutput = await transcribe({
    inputPath: wavPath,
    whisperPath: WHISPER_DIR,
    whisperCppVersion: WHISPER_VERSION,
    model: WHISPER_MODEL,
    tokenLevelTimestamps: true,
    language: process.env.WHISPER_LANG || "pt",
  });

  const { captions } = toCaptions({ whisperCppOutput: whisperOutput });
  fs.writeFileSync(outputPath, JSON.stringify(captions, null, 2));
  console.log(`[WHISPER] Legendas salvas em ${outputPath} (${captions.length} tokens).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
