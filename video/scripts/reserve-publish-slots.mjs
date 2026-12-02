import { computePublishSlot } from './publish-slot.mjs';

const SITE_URL = (process.env.VETOR_SITE_URL || 'https://www.vetor.blog').replace(/\\/$/, '');
const CRON_SECRET = process.env.CRON_SECRET;

async function queueApi(action, payload = {}) {
  if (!CRON_SECRET) throw new Error('CRON_SECRET ausente; não é possível reservar horários.');
  const response = await fetch(`${SITE_URL}/api/cron/video-queue-worker/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${CRON_SECRET}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ action, ...payload }),
    signal: AbortSignal.timeout(30000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success !== true) {
    throw new Error(`Queue API failure (HTTP ${response.status}): ${result.error || 'invalid response'}`);
  }
  return result;
}

async function main() {
  let ids;
  try {
    ids = JSON.parse(process.env.VIDEO_IDS_JSON || '[]');
  } catch {
    throw new Error('VIDEO_IDS_JSON precisa ser um array JSON válido.');
  }
  if (!Array.isArray(ids)) throw new Error('VIDEO_IDS_JSON precisa ser um array.');
  const videoIds = [...new Set(ids.map((id) => String(id || '').trim()).filter(Boolean))];
  if (videoIds.length === 0) {
    console.log('[PUBLISH_SLOT] Nenhum vídeo para reservar.');
    return;
  }

  const leadMinutes = Math.max(0, Math.min(24 * 60, Number(process.env.PUBLISH_SLOT_MIN_LEAD_MINUTES || 60)));
  const referenceTime = new Date(Date.now() + leadMinutes * 60 * 1000);
  const existing = await queueApi('publishSlots');
  const used = Array.isArray(existing.publish_at) ? [...existing.publish_at] : [];

  for (const videoId of videoIds) {
    const publishAt = computePublishSlot(used, referenceTime);
    const result = await queueApi('update', {
      id: videoId,
      updates: { publish_at: publishAt },
    });
    if (!result.video || result.video.id !== videoId) {
      throw new Error('Não foi possível confirmar a reserva do horário do vídeo ' + videoId + '.');
    }
    used.push(publishAt);
    console.log('[PUBLISH_SLOT_RESERVED] queue_id=' + videoId + ' publishAt=' + publishAt);
  }

  console.log('[PUBLISH_SLOT] Reservas únicas confirmadas para ' + videoIds.length + ' vídeo(s).');
}

main().catch((error) => {
  console.error('[PUBLISH_SLOT_RESERVATION_FAILED]', error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
