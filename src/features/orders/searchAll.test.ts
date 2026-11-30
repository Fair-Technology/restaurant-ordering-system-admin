import { describe, expect, it } from 'vitest';
import type { OrderSearchRowDto } from '../../services/api';
import { activeSearchAll, appendSearchPage, createdAtWindow, hasMoreSearchAll, viewFoundNothing, type SearchAllState, type ViewMatchCounts } from './searchAll';

const base: ViewMatchCounts = { query: 'zoe', loading: false, kind: 'live', groupCounts: [0, 0, 0], finishedTodayCount: 0, dayCount: 0, upcomingCount: 0 };
const row = (id: string): OrderSearchRowDto => ({ id, orderRef: id, createdAt: '2026-01-01T10:00:00.000Z', state: 'COMPLETED', displayState: 'COMPLETED' });

describe('viewFoundNothing', () => {
  it('board/list: needs every group AND finished-today empty', () => {
    expect(viewFoundNothing(base)).toBe(true);
    expect(viewFoundNothing({ ...base, groupCounts: [0, 1, 0] })).toBe(false);
    expect(viewFoundNothing({ ...base, finishedTodayCount: 1 })).toBe(false);
  });
  it('day view uses dayCount', () => {
    expect(viewFoundNothing({ ...base, kind: 'history', groupCounts: [5], dayCount: 0 })).toBe(true);
    expect(viewFoundNothing({ ...base, kind: 'history', dayCount: 2 })).toBe(false);
  });
  it('pre-orders uses upcomingCount', () => {
    expect(viewFoundNothing({ ...base, kind: 'upcoming', upcomingCount: 0 })).toBe(true);
    expect(viewFoundNothing({ ...base, kind: 'upcoming', upcomingCount: 1 })).toBe(false);
  });
  it('is false under 3 trimmed characters, when empty, or while loading', () => {
    expect(viewFoundNothing({ ...base, query: 'zo' })).toBe(false);
    expect(viewFoundNothing({ ...base, query: ' zo ' })).toBe(false);
    expect(viewFoundNothing({ ...base, query: '' })).toBe(false);
    expect(viewFoundNothing({ ...base, query: ' zoe ' })).toBe(true);
    expect(viewFoundNothing({ ...base, loading: true })).toBe(false);
  });
});

describe('activeSearchAll', () => {
  const state: SearchAllState = { query: 'zoe', dayKey: '"today"', rows: [row('a')], page: 1, pageSize: 20, total: 1 };
  it('is active only for the exact query and day', () => {
    expect(activeSearchAll(state, 'zoe', '"today"')).toBe(state);
    expect(activeSearchAll(state, 'zoey', '"today"')).toBeNull(); // edited
    expect(activeSearchAll(state, '', '"today"')).toBeNull(); // cleared
    expect(activeSearchAll(state, 'zoe', '"last7"')).toBeNull(); // range changed
    expect(activeSearchAll(null, 'zoe', '"today"')).toBeNull();
  });
});

describe('load more', () => {
  const state: SearchAllState = { query: 'zoe', dayKey: 'd', rows: [row('a'), row('b')], page: 1, pageSize: 2, total: 3 };
  it('appends the next page and keeps earlier rows', () => {
    const next = appendSearchPage(state, { page: 2, pageSize: 2, total: 3, orders: [row('c')] });
    expect(next.rows.map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect(next.page).toBe(2);
  });
  it('ignores a page already shown and drops duplicate ids', () => {
    expect(appendSearchPage(state, { page: 1, pageSize: 2, total: 3, orders: [row('z')] })).toBe(state);
    expect(appendSearchPage(state, { page: 2, pageSize: 2, total: 3, orders: [row('b'), row('c')] }).rows.map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });
  it('has more only while page * pageSize < total', () => {
    expect(hasMoreSearchAll(state)).toBe(true);
    expect(hasMoreSearchAll({ page: 2, pageSize: 2, total: 3 })).toBe(false);
    expect(hasMoreSearchAll({ page: 1, pageSize: 20, total: 20 })).toBe(false);
  });
  it('total 0 means the no-match-in-any-date state (no rows, no load more)', () => {
    const empty: SearchAllState = { ...state, rows: [], total: 0 };
    expect(empty.total === 0).toBe(true);
    expect(hasMoreSearchAll(empty)).toBe(false);
  });
});

describe('createdAtWindow', () => {
  it('spans one second from the exact instant', () => {
    expect(createdAtWindow('2026-01-01T10:00:00.123Z')).toEqual({ from: '2026-01-01T10:00:00.123Z', to: '2026-01-01T10:00:01.123Z' });
  });
});
