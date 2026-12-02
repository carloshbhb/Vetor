# FreeLLMAPI gateway for Vetor

This stack runs the upstream FreeLLMAPI Docker image on a persistent VPS and exposes only the two routes required by the Vetor backend. It does not run in Vercel Functions. The Compose manifest pins the reviewed upstream image to `v0.16.55`; upgrade the tag deliberately after checking release notes and rerunning the gateway smoke tests.

## Requirements

- A Linux VPS with Docker Engine and Docker Compose v2.
- A DNS A/AAAA record for a dedicated hostname pointing to the VPS.
- Inbound TCP ports 80 and 443 open for Caddy TLS issuance and HTTPS.
- SSH access to the VPS.

## Install

```bash
cd ops/freellmapi
cp .env.example .env
```

Edit `.env`: set `FREELLMAPI_DOMAIN`, `ACME_EMAIL`, and generate the encryption key:

```bash
openssl rand -hex 32
```

Paste the generated 64-character hexadecimal value into `ENCRYPTION_KEY`. Do not change it later unless you intentionally migrate/re-encrypt the provider-key database.

Start the gateway:

```bash
docker compose pull
docker compose up -d
docker compose ps
docker compose logs -f freellmapi caddy
```

The named `freellmapi-data` volume persists the SQLite database. Caddy automatically obtains and renews TLS for the hostname.

## Configure providers without publishing the dashboard

The dashboard is intentionally not exposed on the public hostname. Open an SSH tunnel from your workstation:

```bash
ssh -L 3001:127.0.0.1:3001 USER@YOUR_VPS
```

While the tunnel is open, visit `http://127.0.0.1:3001`. Add provider keys, enable only chat models tested for OpenAI Chat Completions and JSON mode, and create/review the active ordered fallback chain. Copy the unified inference key shown by FreeLLMAPI. Never copy provider keys into the Vetor repository.

The public Caddy hostname forwards only:
- `POST /v1/chat/completions`
- `GET /v1/models`

Dashboard, key-management routes, docs and other administrative paths return 404 from the public hostname.

## Verify the gateway

```bash
curl -fsS "https://llm.example.com/v1/models?execution_status=ready" \
  -H "Authorization: Bearer YOUR_UNIFIED_KEY"
```

Then test a single short chat completion against `https://$FREELLMAPI_DOMAIN/v1/chat/completions` using `model: "auto"` and `response_format: {"type":"json_object"}`. Confirm that the answer is JSON and the response contains a routed-model header.

## Connect Vetor

Set these values only in the secure Vercel Production and GitHub Actions secret stores:

```env
FREELLMAPI_BASE_URL=https://llm.example.com/v1
FREELLMAPI_API_KEY=THE_UNIFIED_KEY_FROM_FREELLMAPI
FREELLMAPI_MODEL=auto
```

Use the actual domain and unified key. Do not store the key in this file, a commit, issue, or chat message. The Vetor adapter defaults to `auto`, which follows the active ordered chain you configured. Avoid `auto:smart` for editorial generation because it ranks all enabled models rather than honoring that chain.

From the Vetor checkout, put the values in a protected local `.env.local`, then run `bash scripts/setup-vercel-env.sh` and `bash scripts/setup-github-secrets.sh`. Those scripts set Vercel Production and GitHub Actions secrets respectively. Review the values in the relevant control panels without printing the secrets in logs.

## Operations

- Keep the pinned `v0.16.55` image until an upgrade has been reviewed; update the tag deliberately, then repeat the models and JSON-chat smoke tests.
- Back up the named `freellmapi-data` volume and the `.env` encryption key together.
- Never expose port 3001 on a public interface.
- Keep the public VPS firewall limited to 22 (or your SSH port), 80 and 443.
- Free provider quotas and availability change; keep the direct OpenRouter/Groq/NVIDIA routes in Vetor as primary fallbacks.

## Version and operational risk

- The Docker image is pinned to `ghcr.io/tashfeenahmed/freellmapi:v0.16.55`, the latest tagged container image verified on 2026-12-01. Do not change it to `:latest` in production. Review the upstream release page before upgrades and validate `/v1/models` plus a JSON chat completion afterwards.
- Upstream describes FreeLLMAPI as intended for personal experimentation. Treat it as an **optional best-effort fallback**, not a provider with an SLA or a dependency that can block the direct OpenRouter/Groq/NVIDIA routes.
- The gateway requires a persistent VPS, a dedicated DNS record, ports 80/443 for Caddy and an encryption key/SQLite volume backup. It is deliberately not deployed in Vercel Functions or as an ephemeral sandbox.
