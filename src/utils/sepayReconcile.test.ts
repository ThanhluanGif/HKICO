import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectRealtimePaymentTransitions,
  extractSseEventsFromBuffer,
  matchOrphanTransferToOrder,
  parseSePayTransferCandidate,
  reconcileSePayItems,
  type OrphanTransferRecord,
  type PaymentOrderRealtimeLike,
  type ReconcilableOrder,
} from './sepayReconcile';

test('parseSePayTransferCandidate accepts SePay Virtual Account (subAccount / sub_account) and main account', () => {
  const vaWebhook = parseSePayTransferCandidate(
    {
      id: 901,
      accountNumber: '1234567890',
      subAccount: '96247HKICO',
      transferType: 'in',
      transferAmount: 50000,
      content: 'MBVCB.9988.HKICO TE013575 ABC',
      referenceCode: 'FT261204001',
    },
    '96247HKICO'
  );
  assert.ok(vaWebhook);
  assert.equal(vaWebhook.amountVnd, 50000);
  assert.equal(vaWebhook.txRef, 'FT261204001');
  assert.ok(vaWebhook.normalizedContent.includes('HKICOTE013575'));

  const vaUserApi = parseSePayTransferCandidate(
    {
      id: '902',
      account_number: '1234567890',
      sub_account: 'VQRQ123456',
      amount_in: '99000.00',
      amount_out: '0.00',
      transaction_content: 'HKICO013575XY thanh toan',
      reference_number: 'FT261204002',
    },
    'VQRQ123456'
  );
  assert.ok(vaUserApi);
  assert.equal(vaUserApi.amountVnd, 99000);
  assert.equal(vaUserApi.txRef, 'FT261204002');

  // Wrong account is strictly rejected
  const wrongAcct = parseSePayTransferCandidate(
    {
      id: 903,
      account_number: '1111111111',
      sub_account: '2222222222',
      amount_in: '99000.00',
      amount_out: '0.00',
      transaction_content: 'HKICO013575XY',
    },
    '96247HKICO'
  );
  assert.equal(wrongAcct, null);

  // Outgoing transfers are strictly ignored
  const outgoing = parseSePayTransferCandidate({
    id: 904,
    account_number: '1234567890',
    amount_in: '0.00',
    amount_out: '50000.00',
    transaction_content: 'HKICO013575XY',
  });
  assert.equal(outgoing, null);
});

test('reconcileSePayItems matches pending orders, blocks underpayment, deduplicates IDs, and supports orphan retroactive matching', () => {
  const orders: ReconcilableOrder[] = [
    {
      orderId: 'ord_1',
      amountVnd: 49000,
      transferCode: 'HKICO123456',
      webhookPaid: false,
      webhookTxRef: '',
      webhookAmountVnd: 0,
      webhookPaidAt: null,
    },
  ];
  const orphans: OrphanTransferRecord[] = [];
  const processed = new Set<string>();
  const recordKey = (k: string) => {
    processed.add(k);
  };

  // Underpayment must NOT match ord_1
  const resUnder = reconcileSePayItems({
    rawItems: [
      {
        id: '1001',
        amount_in: '10000.00',
        amount_out: '0.00',
        transaction_content: 'HKICO123456',
        reference_number: 'FT_UNDER',
      },
    ],
    orders,
    orphans,
    processedKeys: processed,
    onRecordProcessedKey: recordKey,
    source: 'sepay_api',
    nowIso: '2026-12-04T10:00:00.000Z',
  });
  assert.equal(resUnder.matchedCount, 0);
  assert.equal(orders[0].webhookPaid, false);

  // Full payment matches ord_1; unmatched transfer for future order stored as orphan
  const resExact = reconcileSePayItems({
    rawItems: [
      {
        id: '1002',
        sub_account: '96247VA',
        amount_in: '49000.00',
        amount_out: '0.00',
        transaction_content: 'Chuyen tien HKICO 123456',
        reference_number: 'FT_OK_1',
      },
      {
        id: '1003',
        sub_account: '96247VA',
        amount_in: '99000.00',
        amount_out: '0.00',
        transaction_content: 'HKICO999888 chuyen som',
        reference_number: 'FT_EARLY_2',
      },
    ],
    orders,
    orphans,
    processedKeys: processed,
    onRecordProcessedKey: recordKey,
    source: 'sepay_api',
    expectedBankAccount: '96247VA',
    nowIso: '2026-12-04T10:05:00.000Z',
  });
  assert.equal(resExact.matchedCount, 1);
  assert.deepEqual(resExact.matchedOrderIds, ['ord_1']);
  assert.equal(orders[0].webhookPaid, true);
  assert.equal(orders[0].webhookTxRef, 'FT_OK_1');

  // Re-submitting same IDs is cleanly deduplicated
  const resDup = reconcileSePayItems({
    rawItems: [
      {
        id: '1002',
        sub_account: '96247VA',
        amount_in: '49000.00',
        amount_out: '0.00',
        transaction_content: 'Chuyen tien HKICO 123456',
        reference_number: 'FT_OK_1',
      },
    ],
    orders,
    orphans,
    processedKeys: processed,
    onRecordProcessedKey: recordKey,
    source: 'sepay_api',
    expectedBankAccount: '96247VA',
  });
  assert.equal(resDup.duplicateCount, 1);
  assert.equal(resDup.processedCount, 0);

  // Late-registered order matches the stored orphan retroactively
  const lateOrder: ReconcilableOrder = {
    orderId: 'ord_2',
    amountVnd: 99000,
    transferCode: 'HKICO999888',
    webhookPaid: false,
    webhookTxRef: '',
    webhookAmountVnd: 0,
    webhookPaidAt: null,
  };
  const orphanHit = matchOrphanTransferToOrder(lateOrder, orphans);
  assert.ok(orphanHit);
  assert.equal(lateOrder.webhookPaid, true);
  assert.equal(lateOrder.webhookTxRef, 'FT_EARLY_2');
});

test('detectRealtimePaymentTransitions handles initial hydration, pending->paid, webhook claim, and prevents duplicate credit banners', () => {
  const initialOrders: PaymentOrderRealtimeLike[] = [
    { id: 'ord_hist', status: 'paid', fulfilled: true, webhookTxRef: 'FT_OLD' },
    { id: 'ord_p1', status: 'pending', fulfilled: false, webhookTxRef: '' },
    { id: 'ord_p2', status: 'pending', fulfilled: false, webhookTxRef: '' },
  ];

  // Initial hydration must not emit transitions
  const snap0 = detectRealtimePaymentTransitions(null, initialOrders);
  assert.equal(snap0.shouldRefreshWallet, false);
  assert.equal(snap0.newlyPaidOrders.length, 0);
  assert.equal(snap0.newlyCreditedOrders.length, 0);

  // ord_p1 flips to paid (Superadmin confirm), ord_p2 gets webhookTxRef (auto-claim on another tab)
  const snap1 = detectRealtimePaymentTransitions(snap0.nextSnapshotMap, [
    { id: 'ord_hist', status: 'paid', fulfilled: true, webhookTxRef: 'FT_OLD' },
    { id: 'ord_p1', status: 'paid', fulfilled: true, webhookTxRef: '' },
    { id: 'ord_p2', status: 'pending', fulfilled: false, webhookTxRef: 'FT_AUTO_2' },
  ]);
  assert.equal(snap1.shouldRefreshWallet, true);
  assert.deepEqual(
    snap1.newlyPaidOrders.map((o) => o.id),
    ['ord_p1']
  );
  assert.deepEqual(
    snap1.newlyWebhookClaimedOrders.map((o) => o.id),
    ['ord_p2']
  );
  assert.deepEqual(
    snap1.newlyCreditedOrders.map((o) => o.id),
    ['ord_p1', 'ord_p2']
  );

  // Superadmin later finalizes ord_p2 (pending -> paid) which was already webhook-claimed:
  // shouldRefreshWallet is true, newlyPaidOrders has ord_p2, but newlyCreditedOrders is empty (no duplicate banner!)
  const snap2 = detectRealtimePaymentTransitions(snap1.nextSnapshotMap, [
    { id: 'ord_hist', status: 'paid', fulfilled: true, webhookTxRef: 'FT_OLD' },
    { id: 'ord_p1', status: 'paid', fulfilled: true, webhookTxRef: '' },
    { id: 'ord_p2', status: 'paid', fulfilled: true, webhookTxRef: 'FT_AUTO_2' },
  ]);
  assert.equal(snap2.shouldRefreshWallet, true);
  assert.deepEqual(
    snap2.newlyPaidOrders.map((o) => o.id),
    ['ord_p2']
  );
  assert.equal(snap2.newlyCreditedOrders.length, 0);

  // Re-emitting identical snapshot produces zero transitions
  const snap3 = detectRealtimePaymentTransitions(snap2.nextSnapshotMap, [
    { id: 'ord_hist', status: 'paid', fulfilled: true, webhookTxRef: 'FT_OLD' },
    { id: 'ord_p1', status: 'paid', fulfilled: true, webhookTxRef: '' },
    { id: 'ord_p2', status: 'paid', fulfilled: true, webhookTxRef: 'FT_AUTO_2' },
  ]);
  assert.equal(snap3.shouldRefreshWallet, false);
  assert.equal(snap3.newlyPaidOrders.length, 0);
  assert.equal(snap3.newlyCreditedOrders.length, 0);
});

test('extractSseEventsFromBuffer parses CRLF, heartbeat comments, multi-line data, and partial chunks', () => {
  const chunk1 =
    ': keepalive\r\n\r\nevent: connected\r\ndata: {"ok":true}\r\n\r\nevent: payment_matched\ndata: {"orderId":"ord_9"';
  const res1 = extractSseEventsFromBuffer(chunk1);
  assert.equal(res1.events.length, 1);
  assert.deepEqual(res1.events[0], {
    event: 'connected',
    data: '{"ok":true}',
  });
  assert.equal(res1.remainder, 'event: payment_matched\ndata: {"orderId":"ord_9"');

  const chunk2 = `${res1.remainder},"webhookTxRef":"FT777"}\n\n`;
  const res2 = extractSseEventsFromBuffer(chunk2);
  assert.equal(res2.events.length, 1);
  assert.deepEqual(res2.events[0], {
    event: 'payment_matched',
    data: '{"orderId":"ord_9","webhookTxRef":"FT777"}',
  });
  assert.equal(res2.remainder, '');
});

