import { stripVietnameseDiacritics } from './monetization';

export interface ReconcilableOrder {
  orderId: string;
  amountVnd: number;
  transferCode: string;
  webhookPaid: boolean;
  webhookTxRef: string;
  webhookAmountVnd: number;
  webhookPaidAt: string | null;
}

export interface OrphanTransferRecord {
  txRef: string;
  normalizedContent: string;
  amountVnd: number;
  receivedAt: string;
  matchedOrderId?: string;
}

export interface ParsedSePayTransfer {
  providerNumericId: string;
  txRef: string;
  amountVnd: number;
  normalizedContent: string;
  accountNumbers: string[];
}

export function normalizeTransferTextForMatch(raw: string): string {
  return stripVietnameseDiacritics(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function normalizeAccountIdForMatch(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

/**
 * Parses a raw SePay webhook or SePay User API (`/userapi/transactions/list`) item.
 * Handles both main bank account (`accountNumber`/`account_number`) and SePay Virtual
 * Account (`subAccount`/`sub_account`) so VA transfers (e.g. BIDV/VietinBank/OCB) match reliably.
 */
export function parseSePayTransferCandidate(
  item: Record<string, unknown>,
  expectedBankAccount?: string
): ParsedSePayTransfer | null {
  const transferType =
    typeof item.transferType === 'string' ? item.transferType.trim().toLowerCase() : '';
  if (transferType && transferType !== 'in') return null;

  const amountOutRaw = item.amount_out ?? 0;
  const amountInRaw =
    item.transferAmount ?? item.amount_in ?? item.amount ?? item.amountVnd ?? item.value ?? 0;
  const amountVnd = Math.round(Number(amountInRaw) || 0);
  if (amountVnd <= 0 || Number(amountOutRaw) > 0) return null;

  const accountNumbers = Array.from(
    new Set(
      [
        item.accountNumber,
        item.account_number,
        item.subAccount,
        item.sub_account,
      ]
        .map((val) => normalizeAccountIdForMatch(val))
        .filter(Boolean)
    )
  );

  const cleanExpected = normalizeAccountIdForMatch(expectedBankAccount);
  if (cleanExpected && accountNumbers.length > 0 && !accountNumbers.includes(cleanExpected)) {
    return null;
  }

  const contentParts = [
    item.code,
    item.transferCode,
    item.content,
    item.transaction_content,
    item.description,
    item.referenceCode,
    item.reference_number,
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .join(' ');
  const normalizedContent = normalizeTransferTextForMatch(contentParts);
  if (!normalizedContent) return null;

  const providerNumericId =
    item.id !== undefined && item.id !== null && String(item.id).trim() !== ''
      ? String(item.id).trim()
      : '';
  const txRefRaw =
    item.referenceCode ??
    item.reference_number ??
    item.tid ??
    (providerNumericId ? `SEPAY_${providerNumericId}` : undefined) ??
    item.txRef ??
    `WH_${Date.now()}`;
  const txRef = String(txRefRaw || `SEPAY_${Date.now()}`).trim().slice(0, 128);

  return {
    providerNumericId,
    txRef,
    amountVnd,
    normalizedContent,
    accountNumbers,
  };
}

export function matchOrphanTransferToOrder(
  order: ReconcilableOrder,
  orphans: OrphanTransferRecord[]
): OrphanTransferRecord | null {
  if (order.webhookPaid) return null;
  const codeNorm = normalizeTransferTextForMatch(order.transferCode);
  if (!codeNorm) return null;
  const hit = orphans.find(
    (wh) =>
      !wh.matchedOrderId &&
      wh.amountVnd >= order.amountVnd &&
      wh.normalizedContent.includes(codeNorm)
  );
  if (!hit) return null;
  hit.matchedOrderId = order.orderId;
  order.webhookPaid = true;
  order.webhookTxRef = hit.txRef;
  order.webhookAmountVnd = hit.amountVnd;
  order.webhookPaidAt = hit.receivedAt;
  return hit;
}

export function reconcileSePayItems(params: {
  rawItems: Array<Record<string, unknown>>;
  orders: Iterable<ReconcilableOrder>;
  orphans: OrphanTransferRecord[];
  processedKeys: Set<string>;
  onRecordProcessedKey: (key: string) => void;
  source: 'webhook' | 'sepay_api' | 'sepay_test';
  expectedBankAccount?: string;
  nowIso?: string;
}): {
  matchedCount: number;
  matchedOrderIds: string[];
  duplicateCount: number;
  processedCount: number;
} {
  let matchedCount = 0;
  let duplicateCount = 0;
  let processedCount = 0;
  const matchedOrderIds: string[] = [];
  const orderList = Array.from(params.orders);
  const timestampIso = params.nowIso ?? new Date().toISOString();

  for (const item of params.rawItems.slice(0, 50)) {
    const parsed = parseSePayTransferCandidate(item, params.expectedBankAccount);
    if (!parsed) continue;

    const dedupKey = parsed.providerNumericId
      ? `${params.source === 'sepay_test' ? 'test' : 'sepay_id'}:${parsed.providerNumericId}`
      : params.source === 'webhook'
      ? ''
      : `tx:${parsed.txRef}`;

    if (dedupKey && params.processedKeys.has(dedupKey)) {
      duplicateCount += 1;
      continue;
    }

    processedCount += 1;
    let matched = false;
    for (const order of orderList) {
      if (order.webhookPaid) continue;
      const codeNorm = normalizeTransferTextForMatch(order.transferCode);
      if (codeNorm && parsed.normalizedContent.includes(codeNorm) && parsed.amountVnd >= order.amountVnd) {
        order.webhookPaid = true;
        order.webhookTxRef = parsed.txRef;
        order.webhookAmountVnd = parsed.amountVnd;
        order.webhookPaidAt = timestampIso;
        matched = true;
        matchedCount += 1;
        matchedOrderIds.push(order.orderId);
      }
    }

    if (!matched) {
      const alreadyOrphan = params.orphans.some(
        (o) => o.txRef === parsed.txRef && o.normalizedContent === parsed.normalizedContent.slice(0, 240)
      );
      if (!alreadyOrphan) {
        params.orphans.push({
          txRef: parsed.txRef,
          normalizedContent: parsed.normalizedContent.slice(0, 240),
          amountVnd: parsed.amountVnd,
          receivedAt: timestampIso,
        });
      }
    }

    if (dedupKey && params.source !== 'sepay_test') {
      params.onRecordProcessedKey(dedupKey);
    }
  }

  return { matchedCount, matchedOrderIds, duplicateCount, processedCount };
}

export interface PaymentOrderRealtimeLike {
  id: string;
  status: 'pending' | 'paid' | 'cancelled';
  fulfilled: boolean;
  webhookTxRef: string;
}

export interface PaymentOrderRealtimeSnapshot {
  status: 'pending' | 'paid' | 'cancelled';
  fulfilled: boolean;
  webhookTxRef: string;
}

export interface RealtimePaymentTransitionResult<T extends PaymentOrderRealtimeLike> {
  nextSnapshotMap: Map<string, PaymentOrderRealtimeSnapshot>;
  newlyPaidOrders: T[];
  newlyWebhookClaimedOrders: T[];
  newlyCreditedOrders: T[];
  shouldRefreshWallet: boolean;
}

/**
 * Pure, idempotent detector for Firestore `onSnapshot` transitions on `PaymentOrder` documents.
 * - Ignores initial snapshot hydration (`prevSnapshotMap === null`) so historical paid orders
 *   never trigger duplicate notifications on page load.
 * - Detects `pending -> paid` (including cross-tab creation + instant confirmation) AND
 *   `webhookTxRef: '' -> non-empty` (auto-claim via SePay on another tab/device).
 * - Prevents duplicate credit notifications when Superadmin later marks an already
 *   webhook-claimed order as `status: 'paid'`.
 */
export function detectRealtimePaymentTransitions<T extends PaymentOrderRealtimeLike>(
  prevSnapshotMap: ReadonlyMap<string, PaymentOrderRealtimeSnapshot> | null,
  nextOrders: readonly T[]
): RealtimePaymentTransitionResult<T> {
  const nextSnapshotMap = new Map<string, PaymentOrderRealtimeSnapshot>();
  for (const order of nextOrders) {
    nextSnapshotMap.set(order.id, {
      status: order.status,
      fulfilled: Boolean(order.fulfilled),
      webhookTxRef: order.webhookTxRef.trim(),
    });
  }

  if (prevSnapshotMap === null) {
    return {
      nextSnapshotMap,
      newlyPaidOrders: [],
      newlyWebhookClaimedOrders: [],
      newlyCreditedOrders: [],
      shouldRefreshWallet: false,
    };
  }

  const newlyPaidOrders: T[] = [];
  const newlyWebhookClaimedOrders: T[] = [];
  const newlyCreditedOrders: T[] = [];

  for (const order of nextOrders) {
    const prev = prevSnapshotMap.get(order.id);
    const prevHadWebhookClaim = Boolean(prev && prev.webhookTxRef.trim().length > 0);
    const nextHasWebhookClaim = order.webhookTxRef.trim().length > 0;

    if (order.status === 'paid' && (!prev || prev.status !== 'paid')) {
      newlyPaidOrders.push(order);
      if (!prevHadWebhookClaim) {
        newlyCreditedOrders.push(order);
      }
      continue;
    }

    if (order.status === 'pending' && nextHasWebhookClaim && !prevHadWebhookClaim) {
      newlyWebhookClaimedOrders.push(order);
      newlyCreditedOrders.push(order);
    }
  }

  return {
    nextSnapshotMap,
    newlyPaidOrders,
    newlyWebhookClaimedOrders,
    newlyCreditedOrders,
    shouldRefreshWallet: newlyPaidOrders.length > 0 || newlyWebhookClaimedOrders.length > 0,
  };
}

export interface ParsedSseEvent {
  event: string;
  data: string;
}

/**
 * Pure incremental Server-Sent Events (SSE) frame parser for `fetch` ReadableStream readers.
 * Handles CRLF/LF line endings, multi-line `data:` fields, heartbeat comments (`: ping`),
 * and partial chunk boundaries safely.
 */
export function extractSseEventsFromBuffer(rawBuffer: string): {
  events: ParsedSseEvent[];
  remainder: string;
} {
  const normalized = rawBuffer.replace(/\r\n/g, '\n');
  const frames = normalized.split('\n\n');
  const remainder = frames.pop() ?? '';
  const events: ParsedSseEvent[] = [];

  for (const frame of frames) {
    if (!frame.trim()) continue;
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const rawLine of frame.split('\n')) {
      if (!rawLine || rawLine.startsWith(':')) continue;
      const colonIdx = rawLine.indexOf(':');
      const field = colonIdx >= 0 ? rawLine.slice(0, colonIdx) : rawLine;
      let value = colonIdx >= 0 ? rawLine.slice(colonIdx + 1) : '';
      if (value.startsWith(' ')) value = value.slice(1);
      if (field === 'event' && value.trim()) {
        eventName = value.trim();
      } else if (field === 'data') {
        dataLines.push(value);
      }
    }
    if (dataLines.length > 0) {
      events.push({
        event: eventName,
        data: dataLines.join('\n'),
      });
    }
  }

  return { events, remainder };
}

