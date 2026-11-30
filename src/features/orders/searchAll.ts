import type { OrderSearchRowDto } from '../../services/api';

/** The backend rejects a search under this many characters (after trimming), so the button never offers one. */
export const SEARCH_ALL_MIN_CHARS = 3;
export const SEARCH_ALL_PAGE_SIZE = 20;

export interface ViewMatchCounts {
  query: string;
  /** Still fetching the view's orders: an empty list then is not "no match" */
  loading: boolean;
  kind: 'live' | 'upcoming' | 'history';
  /** Live view: order count per group (new / work / ready) */
  groupCounts: number[];
  finishedTodayCount: number;
  dayCount: number;
  upcomingCount: number;
}

/**
 * True when the in-view search found nothing across the ENTIRE current view (all live groups plus
 * Finished today, or the day list, or the pre-orders) and the query is long enough to search every order.
 */
export function viewFoundNothing(v: ViewMatchCounts): boolean {
  if (v.loading || v.query.trim().length < SEARCH_ALL_MIN_CHARS) return false;
  if (v.kind === 'upcoming') return v.upcomingCount === 0;
  if (v.kind === 'history') return v.dayCount === 0;
  return v.groupCounts.every((c) => c === 0) && v.finishedTodayCount === 0;
}

export interface SearchAllState {
  /** The exact query and day selection the rows were fetched for */
  query: string;
  dayKey: string;
  rows: OrderSearchRowDto[];
  page: number;
  pageSize: number;
  total: number;
}

/** The panel is only live for the exact query and day it was fetched for: any edit invalidates it. */
export function activeSearchAll(state: SearchAllState | null, query: string, dayKey: string): SearchAllState | null {
  return state && state.query === query && state.dayKey === dayKey ? state : null;
}

export function hasMoreSearchAll(s: Pick<SearchAllState, 'page' | 'pageSize' | 'total'>): boolean {
  return s.page * s.pageSize < s.total;
}

/** Appends a fetched page to what is shown (never replaces it). A page already shown is ignored. */
export function appendSearchPage(
  state: SearchAllState,
  result: { page: number; pageSize: number; total: number; orders: OrderSearchRowDto[] },
): SearchAllState {
  if (result.page <= state.page) return state;
  const seen = new Set(state.rows.map((r) => r.id));
  return {
    ...state,
    rows: [...state.rows, ...result.orders.filter((r) => !seen.has(r.id))],
    page: result.page,
    pageSize: result.pageSize,
    total: result.total,
  };
}

/** Narrow createdAt window (inclusive from, exclusive to) that contains exactly the given order's instant. */
export function createdAtWindow(createdAt: string): { from: string; to: string } {
  const ms = Date.parse(createdAt);
  return { from: new Date(ms).toISOString(), to: new Date(ms + 1000).toISOString() };
}
