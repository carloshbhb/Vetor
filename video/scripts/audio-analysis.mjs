import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPT_PATH = fileURLToPath(new URL("./audio-analysis.py", import.meta.url));

export function analyzeAudioFile(audioPath, {
  kind = "narration",
  python = process.env.PYTHON || "python",
  timeoutMs = 60_000,
} = {}) {
  if (!audioPath || !["narration", "music"].includes(kind)) return null;
  const result = spawnSync(python, [
    SCRIPT_PATH,
    "--input", String(audioPath),
    "--kind", kind,
    "--max-events", "96",
  ], {
    encoding: "utf8",
    timeout: timeoutMs,
    maxBuffer: 2 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.error || result.status !== 0) {
    const reason = result.error?.message || result.stderr || "exit=" + result.status;
    console.warn("[LIBROSA] Análise opcional indisponível; preservando o render padrão: " + String(reason).slice(0, 240));
    return null;
  }
  try {
    const parsed = JSON.parse(result.stdout);
    if (parsed?.error || !Number.isFinite(parsed?.durationSeconds)) {
      throw new Error(parsed?.error || "resposta de análise incompleta");
    }
    return parsed;
  } catch (error) {
    console.warn("[LIBROSA] Saída inválida; preservando o render padrão: " +
      (error instanceof Error ? error.message : String(error)).slice(0, 240));
    return null;
  }
}
