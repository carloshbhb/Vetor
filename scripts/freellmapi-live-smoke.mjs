#!/usr/bin/env node

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(name + " não configurada.");
  return value;
}

function gatewayBaseURL(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("FREELLMAPI_BASE_URL precisa ser uma URL absoluta.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("FREELLMAPI_BASE_URL deve usar HTTPS.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const loopback = host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (url.protocol !== "https:" && !loopback) {
    throw new Error("O smoke test aceita HTTP somente em loopback; use HTTPS no servidor.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("FREELLMAPI_BASE_URL não pode conter credenciais, query ou fragmento.");
  }
  const path = url.pathname.replace(/\/+$/, "");
  url.pathname = path.endsWith("/v1") ? path : path + "/v1";
  return url.toString().replace(/\/+$/, "");
}

async function readJson(response, label) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(label + " retornou conteúdo que não é JSON (HTTP " + response.status + ").");
  }
}

async function main() {
  const baseURL = gatewayBaseURL(required("FREELLMAPI_BASE_URL"));
  const apiKey = required("FREELLMAPI_API_KEY");
  const model = process.env.FREELLMAPI_MODEL?.trim() || "auto";

  const catalogResponse = await fetch(baseURL + "/models?execution_status=ready", {
    headers: { Authorization: "Bearer " + apiKey },
    signal: AbortSignal.timeout(15_000),
  });
  if (!catalogResponse.ok) {
    throw new Error("FreeLLMAPI /models falhou com HTTP " + catalogResponse.status + ".");
  }
  const catalog = await readJson(catalogResponse, "FreeLLMAPI /models");
  const readyModels = Array.isArray(catalog.data) ? catalog.data : [];
  if (readyModels.length === 0) {
    throw new Error("FreeLLMAPI não listou nenhum modelo pronto para execução.");
  }
  console.log("[FreeLLMAPI] Catálogo autenticado acessível; modelos prontos:", readyModels.length);

  const completionResponse = await fetch(baseURL + "/chat/completions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "Responda exclusivamente com JSON válido." },
        { role: "user", content: 'Retorne exatamente o objeto {"gateway":"ok"}.' },
      ],
      max_tokens: 48,
      temperature: 0,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!completionResponse.ok) {
    throw new Error("FreeLLMAPI /chat/completions falhou com HTTP " + completionResponse.status + ".");
  }

  const completion = await readJson(completionResponse, "FreeLLMAPI /chat/completions");
  const content = completion.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("FreeLLMAPI não retornou choices[0].message.content em texto.");
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("O modelo não respeitou response_format=json_object.");
  }
  if (parsed?.gateway !== "ok") {
    throw new Error("O conteúdo JSON não correspondeu ao contrato mínimo do smoke test.");
  }

  const routedVia = completionResponse.headers.get("x-routed-via") || completion.model || "não informado";
  console.log("[FreeLLMAPI] Chat completion aprovada; rota/modelo:", routedVia);
  console.log("[FreeLLMAPI] response_format=json_object aprovado; tokens:", completion.usage?.total_tokens ?? "não informado");
  console.log("[FreeLLMAPI] Smoke test concluído. Nenhum conteúdo foi gravado no Vetor.");
}

main().catch((error) => {
  console.error("[FreeLLMAPI] Smoke test falhou:", error instanceof Error ? error.message : "erro não identificado");
  process.exitCode = 1;
});
