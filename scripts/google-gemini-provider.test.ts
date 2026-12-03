import assert from "node:assert/strict";
import { buildLLMProviderOrder, chatCompletion } from "../src/lib/llm-provider";

assert.deepEqual(
  buildLLMProviderOrder(false, false, false, false, true),
  ["google"],
  "Google AI can serve as a standalone script-generation provider"
);

const keys = [
  "OPENROUTER_API_KEY",
  "GROQ_API_KEY",
  "NVIDIA_API_KEY",
  "GOOGLE_AI_API_KEY",
  "GEMINI_SCRIPT_MODEL",
  "GEMINI_RESEARCH_MODEL",
  "FREELLMAPI_API_KEY",
  "FREELLMAPI_BASE_URL",
] as const;
const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
const originalFetch = globalThis.fetch;
const observed: Array<{ url: string; headers: Headers; body: Record<string, any> }> = [];
let attempt = 0;

async function main(): Promise<void> {
  try {
    for (const key of keys) delete process.env[key];
    process.env.GOOGLE_AI_API_KEY = "gemini-test-key";
    process.env.GEMINI_SCRIPT_MODEL = "gemini-2.5-flash";

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = JSON.parse(String(init?.body || "{}")) as Record<string, any>;
      observed.push({ url, headers: new Headers(init?.headers), body });
      attempt += 1;
      const content = attempt === 1 ? '{"ok":false}' : '{"ok":true}';
      return new Response(JSON.stringify({
        candidates: [{
          content: { role: "model", parts: [{ text: content }] },
          finishReason: "STOP",
        }],
      }), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;

    const output = await chatCompletion({
      systemPrompt: "Return only a JSON object.",
      userPrompt: "Return { ok: true } as JSON.",
      temperature: 0.2,
      maxTokens: 128,
      deadlineMs: 15_000,
      maxAttemptsPerModel: 1,
      maxAttemptsByProvider: { google: 2 },
      providerTimeouts: { google: 6_000 },
      responseFormat: { type: "json_object" },
      validateResponse: (candidate) => {
        try { return JSON.parse(candidate).ok === true; } catch { return false; }
      },
    });

    assert.equal(output, '{"ok":true}', "the valid correction response must be returned");
    assert.equal(observed.length, 2, "Gemini gets one bounded correction attempt after a rejected response");
    assert.ok(observed[0].url.startsWith("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"));
    assert.ok(!observed[0].url.includes("gemini-test-key"), "the API key must not be exposed in request URLs");
    assert.equal(observed[0].headers.get("x-goog-api-key"), "gemini-test-key", "the API key is sent through the recommended auth header");
    assert.equal(observed[0].body.systemInstruction.parts[0].text, "Return only a JSON object.");
    assert.equal(observed[0].body.contents[0].parts[0].text, "Return { ok: true } as JSON.");
    assert.equal(observed[0].body.generationConfig.responseMimeType, "application/json");
    assert.equal(observed[0].body.generationConfig.maxOutputTokens, 128);
    assert.match(observed[1].body.contents[0].parts[0].text, /CORREÇÃO OBRIGATÓRIA/);
    console.log("Google Gemini native JSON provider test passed.");
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of keys) {
      const value = previous[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

main().catch((error: unknown) => {
  console.error("Google Gemini provider contract test failed:", error);
  process.exitCode = 1;
});
