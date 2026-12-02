export function computePublishSlot(usedPublishAts = [], now = new Date(), slotsEnv = process.env.PUBLISH_SLOTS) {
  const slots = String(slotsEnv || '10:00,11:30,13:00,14:30,16:00,17:30,19:00,20:30,21:30,22:30')
    .split(',')
    .map((value) => value.trim())
    .filter((value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value));

  const brtParts = (date) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type)?.value || '00';
    let hour = get('hour');
    if (hour === '24') hour = '00';
    return {
      year: get('year'), month: get('month'), day: get('day'),
      hour, minute: get('minute'),
    };
  };

  const slotMinutes = (slot) => {
    const [hour, minute] = String(slot).split(':').map(Number);
    return hour * 60 + minute;
  };

  const current = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(current.getTime())) throw new Error('Invalid publish-slot reference time.');
  const today = brtParts(current);
  const todayKey = `${today.year}-${today.month}-${today.day}`;
  const nowMinutes = Number(today.hour) * 60 + Number(today.minute);
  const usedByDate = new Map();

  for (const iso of (Array.isArray(usedPublishAts) ? usedPublishAts : [])) {
    const timestamp = Date.parse(String(iso || ''));
    if (!Number.isFinite(timestamp)) continue;
    const parts = brtParts(new Date(timestamp));
    const key = `${parts.year}-${parts.month}-${parts.day}`;
    const time = `${parts.hour.padStart(2, '0')}:${parts.minute.padStart(2, '0')}`;
    if (!usedByDate.has(key)) usedByDate.set(key, new Set());
    usedByDate.get(key).add(time);
  }

  // Look ahead one local calendar day at a time and account for reservations
  // on future days too. This prevents parallel workers from selecting the same
  // first slot tomorrow when today's schedule is already full.
  for (let dayOffset = 0; dayOffset < 30; dayOffset += 1) {
    const dateParts = brtParts(new Date(current.getTime() + dayOffset * 24 * 60 * 60 * 1000));
    const dateKey = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
    const usedTimes = usedByDate.get(dateKey) || new Set();

    for (const slot of slots) {
      if (usedTimes.has(slot)) continue;
      if (dayOffset === 0 && slotMinutes(slot) <= nowMinutes) continue;
      const [hour, minute] = slot.split(':');
      return new Date(`${dateKey}T${hour}:${minute}:00-03:00`).toISOString();
    }
  }

  throw new Error('No available YouTube publish slot found in the next 30 days.');
}
