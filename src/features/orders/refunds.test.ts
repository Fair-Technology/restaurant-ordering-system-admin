import { describe, expect, it } from 'vitest';

import {
  canCancelOrder,
  canRefund,
  chargedCents,
  comboLineGroup,
  itemSelectionCents,
  lastRefundFailed,
  parseAmountToCents,
  refundReasonLabel,
  refundableCents,
  remainingQuantities,
  selectionToItems,
  setLineQuantity,
} from './refunds';

const paid = { state: 'COMPLETED', paymentStatus: 'paid', subtotalCents: 1000, refundedCents: 0 };

describe('refund helpers', () => {
  it('turns a typed amount into cents', () => {
    expect(parseAmountToCents('3,50')).toBe(350);
    expect(parseAmountToCents('3.50')).toBe(350);
    expect(parseAmountToCents('10')).toBe(1000);
    expect(parseAmountToCents('1,5')).toBe(150);
    for (const bad of ['abc', '-1', '3,505', '0', '', '1,2,3', '1.2,3', '1,000.00']) {
      expect(parseAmountToCents(bad)).toBeNull();
    }
  });

  it('who may refund what', () => {
    expect(canRefund(paid, ['refund_orders'])).toBe(true);
    expect(canRefund(paid, ['view_orders'])).toBe(false);
    expect(canRefund({ ...paid, state: 'PLACED' }, ['refund_orders'])).toBe(false);
    expect(canRefund({ ...paid, paymentStatus: 'refunded', refundedCents: 1000 }, ['refund_orders'])).toBe(false);
    expect(canRefund({ ...paid, paymentStatus: 'authorized' }, ['refund_orders'])).toBe(false);
    expect(canRefund({ ...paid, paymentStatus: 'not_paid_online' }, ['refund_orders'])).toBe(false);
    expect(
      canRefund({ ...paid, paymentStatus: 'partially_refunded', refundedCents: 700 }, ['refund_orders']),
    ).toBe(true);
  });

  it('refundable amount', () => {
    expect(refundableCents({ subtotalCents: 1000, refundedCents: 250 })).toBe(750);
  });

  it('counts what is left on each line', () => {
    expect(
      remainingQuantities({
        items: [{ quantity: 1 }, { quantity: 2 }],
        refunds: [{ lines: [{ lineIndex: 1, quantity: 1 }] }, { lines: [] }],
      }),
    ).toEqual([1, 1]);
  });

  it('a refund Stripe failed frees its items again', () => {
    expect(
      remainingQuantities({
        items: [{ quantity: 1 }, { quantity: 2 }],
        refunds: [{ lines: [{ lineIndex: 1, quantity: 2 }], reversed: true }, { lines: [], reversal: true }],
      }),
    ).toEqual([1, 2]);
  });

  it('an ended order can be refunded again after a failure', () => {
    const ended = { state: 'REFUNDED', paymentStatus: 'paid', subtotalCents: 1000, refundedCents: 0 };
    expect(canRefund(ended, ['refund_orders'])).toBe(true);
    expect(canRefund({ ...ended, paymentStatus: 'refunded', refundedCents: 1000 }, ['refund_orders'])).toBe(false);
  });

  it('adds up the ticked items', () => {
    const order = { items: [{ unitPriceCents: 1050 }, { unitPriceCents: 350 }] };
    expect(itemSelectionCents(order, { 1: 1 })).toBe(350);
    expect(itemSelectionCents(order, { 0: 1, 1: 2 })).toBe(1750);
    expect(itemSelectionCents(order, {})).toBe(0);
  });

  it('a discounted line refunds what was paid for it', () => {
    const items = [
      { unitPriceCents: 1050, quantity: 1, lineTotalCents: 1050, discountCents: 250 },
      { unitPriceCents: 350, quantity: 2, lineTotalCents: 700, discountCents: 133 },
    ];
    expect(itemSelectionCents({ items, refunds: [] }, { 1: 1 })).toBe(283);
    expect(itemSelectionCents({ items, refunds: [{ lines: [{ lineIndex: 1, quantity: 1 }] }] }, { 1: 1 })).toBe(284);
    expect(itemSelectionCents({ items, refunds: [] }, { 0: 1, 1: 2 })).toBe(1367);
  });

  it('a failed refund and its reversal entry do not shift the discounted price share', () => {
    const items = [{ unitPriceCents: 350, quantity: 2, lineTotalCents: 700, discountCents: 133 }];
    const line = [{ lineIndex: 0, quantity: 1 }];
    expect(itemSelectionCents({ items, refunds: [{ lines: line, reversed: true }] }, { 0: 1 })).toBe(283);
    expect(itemSelectionCents({ items, refunds: [{ lines: line, reversal: true }] }, { 0: 1 })).toBe(283);
  });

  it('turns the selection into request items', () => {
    expect(selectionToItems({ 1: 1, 0: 0, 3: 2 })).toEqual([
      { lineIndex: 1, quantity: 1 },
      { lineIndex: 3, quantity: 2 },
    ]);
  });

  it('refundable amount includes the delivery fee', () => {
    expect(refundableCents({ subtotalCents: 1050, totalCents: 1300, refundedCents: 1050 })).toBe(250);
    expect(
      canRefund(
        { state: 'OUT_FOR_DELIVERY', paymentStatus: 'paid', subtotalCents: 1050, totalCents: 1300, refundedCents: 0 },
        ['refund_orders'],
      ),
    ).toBe(true);
    expect(chargedCents({ subtotalCents: 1050 })).toBe(1050);
  });
});

describe('combo lines in the refund panel', () => {
  const items = [
    { combo: { line: 0 } },
    { combo: { line: 0 } },
    {},
    { combo: { line: 3 } },
  ];

  it('a combo line finds the other lines of its combo', () => {
    expect(comboLineGroup(items, 0)).toEqual([0, 1]);
    expect(comboLineGroup(items, 1)).toEqual([0, 1]);
    expect(comboLineGroup(items, 2)).toEqual([2]);
    expect(comboLineGroup(items, 3)).toEqual([3]);
  });

  it('ticking one line of a combo ticks all of them, and unticking clears all', () => {
    const left = [2, 2, 1, 2];
    const ticked = setLineQuantity(items, left, {}, 1, 1);
    expect(ticked).toEqual({ 0: 1, 1: 1 });
    expect(setLineQuantity(items, left, ticked, 0, 0)).toEqual({ 0: 0, 1: 0 });
    expect(setLineQuantity(items, left, ticked, 2, 1)).toEqual({ 0: 1, 1: 1, 2: 1 });
  });

  it('is capped by the combo line with the least left', () => {
    expect(setLineQuantity(items, [2, 1, 1, 2], {}, 0, 2)).toEqual({ 0: 1, 1: 1 });
  });
});

describe('lastRefundFailed', () => {
  it('is false without refunds', () => {
    expect(lastRefundFailed({ paymentStatus: 'paid', refunds: [] })).toBe(false);
  });

  it('is false for a refund that went through', () => {
    expect(lastRefundFailed({ paymentStatus: 'refunded', refunds: [{ reversal: false }] })).toBe(false);
    expect(lastRefundFailed({ paymentStatus: 'refunded', refunds: [{}] })).toBe(false);
  });

  it('is true when the last entry is a reversal and the order is not fully refunded', () => {
    expect(lastRefundFailed({ paymentStatus: 'paid', refunds: [{ reversal: false }, { reversal: true }] })).toBe(true);
    expect(lastRefundFailed({ paymentStatus: 'partially_refunded', refunds: [{ reversal: true }] })).toBe(true);
  });

  it('is false once the order is refunded, even if the last entry is a reversal', () => {
    expect(lastRefundFailed({ paymentStatus: 'refunded', refunds: [{ reversal: true }] })).toBe(false);
  });

  it('is false when a later entry follows the reversal', () => {
    expect(lastRefundFailed({ paymentStatus: 'paid', refunds: [{ reversal: true }, { reversal: false }] })).toBe(false);
  });
});

describe('canCancelOrder', () => {
  const base = { state: 'ACCEPTED', paymentStatus: 'paid', subtotalCents: 1000, refundedCents: 0 };
  const perms = ['refund_orders'];

  it.each(['ACCEPTED', 'READY', 'OUT_FOR_DELIVERY'])('is true in %s when paid and permitted', (state) => {
    expect(canCancelOrder({ ...base, state }, perms)).toBe(true);
  });

  it.each(['PLACED', 'COMPLETED', 'REFUNDED', 'REJECTED', 'CANCELLED'])('is false in %s', (state) => {
    expect(canCancelOrder({ ...base, state }, perms)).toBe(false);
  });

  it('is false without the refund_orders permission', () => {
    expect(canCancelOrder(base, [])).toBe(false);
  });

  it('is false when nothing is left to refund', () => {
    expect(canCancelOrder({ ...base, paymentStatus: 'partially_refunded', refundedCents: 1000 }, perms)).toBe(false);
  });
});

describe('refundReasonLabel', () => {
  const t = (key: string) => `T(${key})`;

  it('translates the reasonCode', () => {
    expect(refundReasonLabel(t, { reason: 'too_busy', reasonCode: 'too_busy' })).toBe('T(orders.rejectReason.too_busy)');
  });

  it('translates a legacy code stored directly in reason', () => {
    expect(refundReasonLabel(t, { reason: 'too_busy', reasonCode: null })).toBe('T(orders.rejectReason.too_busy)');
    expect(refundReasonLabel(t, { reason: 'closing_soon' })).toBe('T(orders.rejectReason.closing_soon)');
  });

  it('leaves free text unchanged', () => {
    expect(refundReasonLabel(t, { reason: 'Customer called to cancel', reasonCode: null })).toBe('Customer called to cancel');
  });
});
