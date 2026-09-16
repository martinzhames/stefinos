import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAlert, type AlertConditions } from '../src/modules/notifications/alert-evaluation';

const base: AlertConditions = { assetId: 'mainnet:native', threshold: '1.00', armed: true };

describe('alert evaluation', () => {
  it('does nothing while the threshold is not crossed', () => {
    const result = evaluateAlert('price_above', base, '0.90');
    assert.equal(result.met, false);
    assert.equal(result.shouldNotify, false);
    assert.equal(result.conditions.armed, true);
  });

  it('fires once when the price crosses above the threshold', () => {
    const result = evaluateAlert('price_above', base, '1.10');
    assert.equal(result.met, true);
    assert.equal(result.shouldNotify, true);
    assert.equal(result.conditions.armed, false);
    assert.equal(result.conditions.lastPrice, '1.10');
    assert.ok(result.conditions.triggeredAt);
  });

  it('does not renotify while still disarmed and the condition still holds', () => {
    const disarmed: AlertConditions = { ...base, armed: false, triggeredAt: '2026-01-01T00:00:00.000Z' };
    const result = evaluateAlert('price_above', disarmed, '1.20');
    assert.equal(result.shouldNotify, false);
    assert.equal(result.conditions.armed, false);
  });

  it('rearms once the price moves back across the threshold', () => {
    const disarmed: AlertConditions = { ...base, armed: false, triggeredAt: '2026-01-01T00:00:00.000Z' };
    const result = evaluateAlert('price_above', disarmed, '0.80');
    assert.equal(result.met, false);
    assert.equal(result.shouldNotify, false);
    assert.equal(result.conditions.armed, true);
  });

  it('can fire again after rearming and crossing a second time', () => {
    const rearmed: AlertConditions = { ...base, armed: true };
    const result = evaluateAlert('price_above', rearmed, '1.05');
    assert.equal(result.shouldNotify, true);
  });

  it('supports price_below the same way, mirrored', () => {
    const result = evaluateAlert('price_below', base, '0.50');
    assert.equal(result.met, true);
    assert.equal(result.shouldNotify, true);
  });

  it('treats a missing price as unmet without mutating conditions', () => {
    const result = evaluateAlert('price_above', base, null);
    assert.equal(result.met, false);
    assert.equal(result.shouldNotify, false);
    assert.deepEqual(result.conditions, base);
  });

  it('preserves decimal precision instead of coercing through Number', () => {
    const precise: AlertConditions = { assetId: 'mainnet:native', threshold: '1.00000000000000001', armed: true };
    const result = evaluateAlert('price_above', precise, '1.00000000000000002');
    assert.equal(result.met, true);
  });
});
