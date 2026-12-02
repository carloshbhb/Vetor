# Integração opcional do FreeLLMAPI

O Vetor pode usar um gateway FreeLLMAPI como último provedor de contingência para chamadas de chat compatíveis com OpenAI. A ordem existente continua sendo:

1. OpenRouter gratuito (catálogo autenticado e modelos verificados)
2. Groq
3. NVIDIA
4. FreeLLMAPI (opcional)

Sem as duas variáveis obrigatórias do FreeLLMAPI, o Vetor mantém exatamente a cadeia anterior. O gateway não substitui Remotion, Edge TTS, o renderer de vídeo nem a fila/publicação do YouTube.

## Requisitos do gateway

Execute o FreeLLMAPI em um host persistente separado do Next.js/Vercel Functions. O serviço mantém o SQLite e as chaves dos provedores; não o hospede dentro de uma função serverless nem exponha o painel administrativo à internet.

Configure no painel do FreeLLMAPI: pelo menos um provedor com chave válida; modelos de chat habilitados e saudáveis; uma cadeia fallback ativa, curta e ordenada, composta por modelos testados para Chat Completions e saída JSON (response_format); e a chave unificada de inferência exibida no painel. Como o Vetor envia response_format=json_object em vários fluxos, não habilite na cadeia modelos que só aceitam texto livre.

O FreeLLMAPI deve ser acessível pelo Vetor através de HTTPS. Para uma rede privada, use um túnel/reverse proxy com TLS e restrição de origem. Não coloque a chave na URL. Para que o fallback acrescente capacidade de verdade, prefira cadastrar no FreeLLMAPI provedores/contas independentes dos que já estão diretamente configurados no Vetor; reutilizar a mesma conta e a mesma cota pode apenas repetir a falha anterior.

## Variáveis do Vetor

Configure juntas:

```env
FREELLMAPI_BASE_URL=https://seu-gateway.example.com/v1
FREELLMAPI_API_KEY=freellmapi-CHAVE_UNIFICADA
FREELLMAPI_MODEL=auto
```

- FREELLMAPI_BASE_URL: origem do gateway ou base terminada em /v1; o código normaliza o sufixo.
- FREELLMAPI_API_KEY: chave unificada FreeLLMAPI, não uma chave de provedor.
- FREELLMAPI_MODEL: opcional; padrão auto, que respeita a cadeia ativa configurada no painel. Também pode ser um perfil nomeado, como auto:vetor. Evite auto:smart no fluxo editorial: ele ranqueia todos os modelos habilitados e ignora a ordem da cadeia ativa.

Em produção, URL remota com HTTP sem TLS é recusada. HTTP é permitido apenas para loopback em desenvolvimento.

## Configuração dos ambientes

**Vercel Production:** coloque as três variáveis em .env.local no ambiente administrativo seguro e execute bash scripts/setup-vercel-env.sh. O script adiciona as variáveis ao ambiente Production. Não faça commit do arquivo. Depois da configuração, publique somente em Production pelo processo habitual.

**GitHub Actions:** coloque FREELLMAPI_BASE_URL e FREELLMAPI_API_KEY em .env.local e execute bash scripts/setup-github-secrets.sh. O script grava ambos como Actions Secrets. O modelo opcional usa a variável de repositório FREELLMAPI_MODEL; sem ela, o código usa auto:smart.

Os workflows de geração de conteúdo, reviews e smoke test de landing pages recebem essas credenciais como variáveis opcionais. A validação permite FreeLLMAPI como único provedor, mas exige URL e chave em conjunto.

## Verificação de conectividade antes de habilitar geração

Com o serviço no ar, teste a listagem autenticada de modelos prontos:

```bash
curl -fsS "$FREELLMAPI_BASE_URL/models?execution_status=ready" \
  -H "Authorization: Bearer $FREELLMAPI_API_KEY"
```

Confirme que a resposta contém pelo menos um modelo pronto. Faça então uma chamada curta a /chat/completions com model: auto e uma mensagem simples, verificando que o servidor retorna choices[0].message.content.

O Vetor registra o provedor/modelo servido e aplica seus validadores editoriais já existentes. Respostas vazias, erros HTTP, timeouts ou saídas reprovadas pelo validador seguem para o próximo provedor disponível (não há bypass dos validadores).

## Segurança e limites

- Guarde a chave unificada apenas em Vercel Production e GitHub Actions Secrets.
- Não grave chaves dos provedores FreeLLMAPI no projeto Vetor; elas ficam no próprio gateway.
- Use HTTPS, autenticação e controle de rede. FreeLLMAPI é single-user e sem SLA, segundo a documentação upstream.
- Free tiers, cotas, modelos e permissões mudam. A capacidade anunciada pelo agregador não é uma cota contratada.
- O fallback é apenas para inferência de texto/chat. Geração de imagem/vídeo não é integrada por este adaptador.
- A adição deste adaptador não altera as workflows de renderização, Remotion, TTS, fila, quota diária, OAuth ou upload do YouTube.

## Teste real pelo GitHub Actions

Depois que o gateway estiver acessível por HTTPS e os dois secrets `FREELLMAPI_BASE_URL` e `FREELLMAPI_API_KEY` estiverem cadastrados no GitHub, abra **Actions → FreeLLMAPI Live Smoke Test → Run workflow** e digite exatamente `RUN_LIVE_SMOKE` no campo de confirmação. O workflow lista modelos prontos e faz uma única chamada curta com `response_format=json_object`. Ele não grava conteúdo no Supabase, não acessa a fila de vídeos e não publica nada no YouTube. O log não imprime a chave.
