"""Cliente Edge TTS via websocket-client (com suporte a proxy).

Por que este arquivo existe (2026-12-04, Short Note 7 v3):
- A lib `edge-tts` (JS, v1.0.1) e a lib Python `edge-tts` (aiohttp)
  FALHAM neste ambiente: a conexão direta dá
  `SSL: WRONG_VERSION_NUMBER` (o egress faz interceptação TLS) e o
  aiohttp atrás do proxy quebra o handshake WebSocket
  (`WSServerHandshakeError: 101, Invalid connection header`).
- Este cliente usa `websocket-client`, que aceita o proxy HTTP do
  ambiente (`https_proxy`) e completa o handshake. Ele reutiliza os
  helpers da lib Python `edge-tts` (DRM/Sec-MS-GEC, SSML, constantes)
  — só o transporte WebSocket é outro.
- Detalhe do protocolo descoberto depurando os frames: as mensagens
  binárias de áudio NÃO têm separador `\\r\\n\\r\\n`. O formato é:
  2 bytes de prefixo + linhas `Chave:Valor\\r\\n` e o MP3 começa
  imediatamente após o último `\\r\\n` (sync `FF F3`). O parser da
  lib (`get_headers_and_data`) assume `\\r\\n\\r\\n` e por isso
  injetava os cabeçalhos no MP3 (ou perdia o áudio). Aqui o parse é
  linha a linha, parando na primeira linha que não casa com o padrão
  de cabeçalho ASCII.
- Vozes: em 2026-12-04 a lista do serviço NÃO tem mais
  `pt-BR-ThiagoNeural` (o servidor responde `Unsupported voice`).
  pt-BR disponíveis: `pt-BR-AntonioNeural` (masculina),
  `pt-BR-FranciscaNeural` e `pt-BR-ThalitaMultilingualNeural`
  (femininas). Este projeto usa AntonioNeural.
- Dependências: `pip install edge-tts websocket-client`.

Uso:
    python3 scripts/edge_tts_ws.py "Texto em português." pt-BR-AntonioNeural saida.mp3 [--rate +0%]
"""

import os
import re
import sys
from urllib.parse import urlparse

import websocket
from edge_tts.config import TTSConfig
from edge_tts.constants import SEC_MS_GEC_VERSION, WSS_URL
from edge_tts.drm import DRM
from edge_tts.protocol import (
    connect_id,
    date_to_string,
    get_headers_and_data,
    mkssml,
    ssml_headers_plus_data,
)

HEADER_LINE = re.compile(rb"[A-Za-z][A-Za-z0-9-]*:")


def synthesize(text: str, voice: str, outfile: str, rate: str = "+0%") -> int:
    proxy = os.environ.get("https_proxy") or os.environ.get("HTTPS_PROXY") or ""
    pu = urlparse(proxy)
    proxy_auth = (pu.username, pu.password) if pu.username else None

    url = (
        f"{WSS_URL}&ConnectionId={connect_id()}"
        f"&Sec-MS-GEC={DRM.generate_sec_ms_gec()}"
        f"&Sec-MS-GEC-Version={SEC_MS_GEC_VERSION}"
    )
    headers = DRM.headers_with_muid(
        {
            "Pragma": "no-cache",
            "Cache-Control": "no-cache",
            "Origin": "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            " (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0",
        }
    )
    header_list = [f"{k}: {v}" for k, v in headers.items()]

    cfg = TTSConfig(voice=voice, rate=rate, volume="+0%", pitch="+0Hz",
                    boundary="SentenceBoundary")
    ssml = mkssml(cfg, text)

    ws = websocket.create_connection(
        url,
        header=header_list,
        http_proxy_host=pu.hostname,
        http_proxy_port=pu.port,
        http_proxy_auth=proxy_auth,
        proxy_type="http",
        timeout=30,
    )
    try:
        ws.send(
            f"X-Timestamp:{date_to_string()}\r\n"
            "Content-Type:application/json; charset=utf-8\r\n"
            "Path:speech.config\r\n\r\n"
            '{"context":{"synthesis":{"audio":{"metadataoptions":{'
            '"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},'
            '"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n'
        )
        ws.send(ssml_headers_plus_data(connect_id(), date_to_string(), ssml))

        audio = bytearray()
        turn_ended = False
        while True:
            try:
                opcode, data = ws.recv_data()
            except websocket.WebSocketConnectionClosedException:
                break
            if opcode == websocket.ABNF.OPCODE_BINARY:
                pos = 2  # prefixo de 2 bytes
                params: dict[bytes, bytes] = {}
                while HEADER_LINE.match(data[pos:pos + 40]):
                    end = data.find(b"\r\n", pos)
                    if end == -1:
                        break
                    key, value = data[pos:end].split(b":", 1)
                    params[key] = value
                    pos = end + 2
                if params.get(b"Path") == b"audio":
                    audio.extend(data[pos:])
            elif opcode == websocket.ABNF.OPCODE_TEXT:
                raw = data if isinstance(data, bytes) else data.encode("utf-8")
                idx = raw.find(b"\r\n\r\n")
                if idx == -1:
                    continue
                params, _ = get_headers_and_data(raw, idx)
                if params.get(b"Path") == b"turn.end":
                    turn_ended = True
                    break
    finally:
        ws.close()

    if not audio or not turn_ended:
        raise RuntimeError(
            f"Edge TTS sem áudio para {voice!r} (bytes={len(audio)}, turn_ended={turn_ended})"
        )
    with open(outfile, "wb") as f:
        f.write(audio)
    return len(audio)


def main(argv: list[str]) -> int:
    if len(argv) < 4:
        print(__doc__)
        print("Uso: edge_tts_ws.py <texto> <voz> <saida.mp3> [--rate +0%]")
        return 2
    text, voice, outfile = argv[1], argv[2], argv[3]
    rate = "+0%"
    if len(argv) > 4 and argv[4] == "--rate":
        rate = argv[5]
    nbytes = synthesize(text, voice, outfile, rate)
    print(f"OK {nbytes} bytes -> {outfile}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
