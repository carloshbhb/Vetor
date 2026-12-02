import assert from 'node:assert/strict';
import { computePublishSlot } from './publish-slot.mjs';

const now = new Date('2026-12-01T08:00:00-03:00');
const first = computePublishSlot([], now);
const second = computePublishSlot([first], now);
const third = computePublishSlot([first, second], now);

assert.equal(first, '2026-12-01T13:00:00.000Z'); // 10:00 in Sao Paulo
assert.equal(second, '2026-12-01T14:30:00.000Z'); // 11:30 in Sao Paulo
assert.equal(third, '2026-12-01T16:00:00.000Z'); // 13:00 in Sao Paulo

const lateNow = new Date('2026-12-01T23:00:00-03:00');
const tomorrowFirst = '2026-12-02T13:00:00.000Z';
const tomorrowSecond = '2026-12-02T14:30:00.000Z';
assert.equal(computePublishSlot([], lateNow), tomorrowFirst);
assert.equal(computePublishSlot([tomorrowFirst], lateNow), tomorrowSecond);

console.log('publish-slot allocation tests passed (timezone, sequential and next-day reservations).');
