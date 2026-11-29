// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { pendingActionLabelKey } from './useOrderActions';

type O = Parameters<typeof pendingActionLabelKey>[0];
const o = (state: string, fulfilmentMode: string): O => ({ state, fulfilmentMode }) as O;

describe('pendingActionLabelKey', () => {
  it('maps each next action to its pending key', () => {
    expect(pendingActionLabelKey(o('ACCEPTED', 'pickup'))).toBe('orders.live.pending.markReady');
    expect(pendingActionLabelKey(o('ACCEPTED', 'delivery'))).toBe('orders.live.pending.dispatch');
    expect(pendingActionLabelKey(o('READY', 'pickup'))).toBe('orders.live.pending.handOver');
    expect(pendingActionLabelKey(o('READY', 'dine_in'))).toBe('orders.live.pending.served');
    expect(pendingActionLabelKey(o('OUT_FOR_DELIVERY', 'delivery'))).toBe('orders.live.pending.delivered');
  });

  it('is null when there is no next action', () => {
    expect(pendingActionLabelKey(o('COMPLETED', 'pickup'))).toBeNull();
  });
});
