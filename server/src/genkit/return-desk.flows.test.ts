import assert from 'node:assert/strict';
import test from 'node:test';
import { checkReturnEligibilityFlow, lookupOrderFlow } from './return-desk.flows.js';

test('lookupOrderFlow finds an existing order case-insensitively', async () => {
  const result = await lookupOrderFlow({ orderId: 'ord-1042' });
  assert.equal(result.found, true);
  assert.equal(result.order?.orderId, 'ORD-1042');
  assert.equal(result.order?.customerName, 'Elena Navarro');
});

test('lookupOrderFlow returns found=false and an error message for unknown orders', async () => {
  const result = await lookupOrderFlow({ orderId: 'ORD-9999' });
  assert.equal(result.found, false);
  assert.match(result.error ?? '', /not found/i);
});

test('checkReturnEligibilityFlow marks orders within 30 days as eligible', async () => {
  const result = await checkReturnEligibilityFlow({ orderId: 'ORD-1042' });
  assert.equal(result.eligible, true);
  assert.equal(result.maxRefundAmount, 249);
});

test('checkReturnEligibilityFlow rejects orders delivered more than 30 days ago', async () => {
  const result = await checkReturnEligibilityFlow({ orderId: 'ORD-1089' });
  assert.equal(result.eligible, false);
  assert.equal(result.maxRefundAmount, 0);
  assert.match(result.reason, /outside the 30-day return window/i);
});
