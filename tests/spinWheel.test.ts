import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  GIFT_PRIZES,
  SPIN_PRICE_USD,
  computeTargetRotationDeg,
  formatRewardCode,
  getPrizeChancePercent,
  getPrizeIndexAtRotation,
  getTotalPrizeWeight,
  pickWeightedPrizeIndex,
} from '../src/utils/spinWheel.ts';

test('spin price is exactly $5.99 USD and prize weights total 100%', () => {
  assert.equal(SPIN_PRICE_USD, 5.99);
  assert.equal(GIFT_PRIZES.length, 8);
  assert.equal(getTotalPrizeWeight(GIFT_PRIZES), 100);
  const sumPct = GIFT_PRIZES.reduce((s, p) => s + getPrizeChancePercent(p), 0);
  assert.equal(Math.round(sumPct * 10) / 10, 100);
});

test('pickWeightedPrizeIndex handles boundaries deterministically', () => {
  assert.equal(pickWeightedPrizeIndex(0), 0);
  assert.equal(pickWeightedPrizeIndex(-1), 0);
  assert.equal(pickWeightedPrizeIndex(0.239), 0);
  assert.equal(pickWeightedPrizeIndex(0.24), 1);
  assert.equal(pickWeightedPrizeIndex(0.999999), GIFT_PRIZES.length - 1);
  assert.equal(pickWeightedPrizeIndex(5), GIFT_PRIZES.length - 1);
});

test('computeTargetRotationDeg lands every prize cleanly under top pointer', () => {
  let current = 0;
  for (let i = 0; i < GIFT_PRIZES.length; i += 1) {
    const next = computeTargetRotationDeg(current, i, GIFT_PRIZES.length, 5);
    assert.ok(next > current + 5 * 360 - 1, `rotation must advance for prize ${i}`);
    assert.equal(getPrizeIndexAtRotation(next, GIFT_PRIZES.length), i);
    current = next;
  }
});

test('formatRewardCode produces clean uppercase XNYX code', () => {
  assert.equal(formatRewardCode('a1b2c3d4e5'), 'XNYX-A1B2-C3D4');
  assert.equal(formatRewardCode('ff'), 'XNYX-FF00-0000');
});
