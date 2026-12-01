import { describe, expect, it } from 'vitest';
import {
  canGoOnline,
  canToggleOrdersPause,
  isLegalOverdueError,
  isOfflineBySuperadminError,
  formatPauseEnd,
  nextPeriodKey,
  formatPeriodReset,
  autoPausedCount,
  shopPauseOutOfDate,
  cleanOrdersPausedMessage,
  isOrdersPausedAt,
  shopLiveState,
} from './shopStatus';

describe('shopLiveState', () => {
  it('is offline when the owner switched offline', () => {
    expect(shopLiveState({ isPaused: true })).toBe('offline');
  });
  it('is offline when the platform took it offline, even if the owner flag says online', () => {
    expect(shopLiveState({ isPaused: false, offlineBySuperadmin: true })).toBe('offline');
  });
  it('is ordersPaused when online with orders paused', () => {
    expect(shopLiveState({ isPaused: false, ordersPaused: true })).toBe('ordersPaused');
  });
  it('is online otherwise', () => {
    expect(shopLiveState({ isPaused: false, ordersPaused: false })).toBe('online');
  });
  it('treats a missing shop as offline', () => {
    expect(shopLiveState(undefined)).toBe('offline');
  });
});

describe('canGoOnline / canToggleOrdersPause', () => {
  it('blocks going online when taken offline by the platform', () => {
    expect(canGoOnline({ offlineBySuperadmin: true })).toBe(false);
    expect(canGoOnline({ isPaused: true })).toBe(true);
  });
  it('blocks going online while offline for overdue legal documents', () => {
    expect(canGoOnline({ isPaused: true, legalWarning: { offlineReason: 'legal_overdue', items: [] } })).toBe(false);
  });
  it('allows going online during the grace period or with no warning', () => {
    expect(canGoOnline({ legalWarning: { offlineReason: null, items: [] } })).toBe(true);
    expect(canGoOnline({ legalWarning: null })).toBe(true);
  });
  it('only allows the pause toggle while online', () => {
    expect(canToggleOrdersPause({ isPaused: true })).toBe(false);
    expect(canToggleOrdersPause({ isPaused: false })).toBe(true);
    expect(canToggleOrdersPause({ isPaused: false, ordersPaused: true })).toBe(true);
  });
});

describe('isOfflineBySuperadminError', () => {
  it('matches 409 with the code', () => {
    expect(isOfflineBySuperadminError({ status: 409, data: { code: 'SHOP_OFFLINE_BY_SUPERADMIN' } })).toBe(true);
  });
  it('ignores other errors', () => {
    expect(isOfflineBySuperadminError({ status: 409, data: { code: 'OPEN_ORDERS' } })).toBe(false);
    expect(isOfflineBySuperadminError({ status: 500 })).toBe(false);
    expect(isOfflineBySuperadminError(null)).toBe(false);
  });
});

describe('isLegalOverdueError', () => {
  it('matches 409 with the code', () => {
    expect(isLegalOverdueError({ status: 409, data: { code: 'SHOP_LEGAL_OVERDUE' } })).toBe(true);
  });
  it('ignores other errors', () => {
    expect(isLegalOverdueError({ status: 409, data: { code: 'SHOP_OFFLINE_BY_SUPERADMIN' } })).toBe(false);
    expect(isLegalOverdueError({ status: 500, data: { code: 'SHOP_LEGAL_OVERDUE' } })).toBe(false);
    expect(isLegalOverdueError(null)).toBe(false);
  });
});

describe('cleanOrdersPausedMessage', () => {
  it('trims and drops empty', () => {
    expect(cleanOrdersPausedMessage('  busy  ')).toBe('busy');
    expect(cleanOrdersPausedMessage('   ')).toBe('');
  });
});

describe('timed pauses', () => {
  it('a timed pause ends at its end time', () => {
    const shop = { isPaused: false, ordersPaused: true, ordersPausedUntil: '2026-10-17T12:30:00.000Z' };
    expect(shopLiveState(shop, Date.parse('2026-10-17T12:29:59.999Z'))).toBe('ordersPaused');
    expect(shopLiveState(shop, Date.parse('2026-10-17T12:30:00.000Z'))).toBe('online');
  });

  it('formats the end in the shop time zone', () => {
    expect(formatPauseEnd('2026-10-17T12:30:00.000Z', 'Europe/Berlin', 'en')).toBe('14:30');
    expect(formatPauseEnd('2026-10-18T02:00:00.000Z', 'Europe/Berlin', 'de')).toBe('04:00');
  });

  it('counts an automatic pause only while it is in force', () => {
    const auto = { missedOrders: 3, at: 'x' };
    expect(autoPausedCount({ ordersPaused: true, ordersAutoPaused: auto }, 0)).toBe(3);
    expect(autoPausedCount({ ordersPaused: false, ordersAutoPaused: auto }, 0)).toBeNull();
  });

  it('refreshes the shop only when a newer queue disagrees', () => {
    const qp = { ordersPaused: true, ordersPausedUntil: null, ordersAutoPaused: { missedOrders: 3, at: 'x' } };
    const shop = { ordersPaused: false };
    expect(shopPauseOutOfDate(qp, 2000, shop, 1000, 0)).toBe(true);
    expect(shopPauseOutOfDate(qp, 1000, shop, 2000, 0)).toBe(false);
    expect(shopPauseOutOfDate(undefined, 2000, shop, 1000, 0)).toBe(false);
    expect(shopPauseOutOfDate(qp, 2000, { ordersPaused: true, ordersAutoPaused: { missedOrders: 3, at: 'x' } }, 1000, 0)).toBe(false);
  });

  it('treats an unreadable end time as still paused, and no end as until switched back', () => {
    expect(shopLiveState({ isPaused: false, ordersPaused: true, ordersPausedUntil: 'garbage' }, 0)).toBe('ordersPaused');
    expect(shopLiveState({ isPaused: false, ordersPaused: true, ordersPausedUntil: null }, 0)).toBe('ordersPaused');
  });

  it('refresh decision checks pause state and missed-order count separately, and ignores an equally old queue', () => {
    const none = null;
    // queue says paused (no auto), shop says not paused -> refresh (pause flag alone)
    expect(shopPauseOutOfDate({ ordersPaused: true, ordersPausedUntil: none, ordersAutoPaused: none }, 2000, { ordersPaused: false }, 1000, 0)).toBe(true);
    // same paused flag, different auto-pause count -> refresh (count alone)
    const auto = (n: number) => ({ missedOrders: n, at: 'x' });
    expect(shopPauseOutOfDate({ ordersPaused: true, ordersPausedUntil: none, ordersAutoPaused: auto(4) }, 2000, { ordersPaused: true, ordersAutoPaused: auto(3) }, 1000, 0)).toBe(true);
    // queue fetched at the same instant as the shop is not newer
    expect(shopPauseOutOfDate({ ordersPaused: true, ordersPausedUntil: none, ordersAutoPaused: none }, 1000, { ordersPaused: false }, 1000, 0)).toBe(false);
  });
});

describe('isOrdersPausedAt (drives the inverted Accepting orders switch)', () => {
  const until = '2026-10-17T12:30:00.000Z';
  it('is true during an active pause', () => {
    expect(isOrdersPausedAt({ ordersPaused: true, ordersPausedUntil: null }, 0)).toBe(true);
    expect(isOrdersPausedAt({ ordersPaused: true, ordersPausedUntil: until }, Date.parse(until) - 1)).toBe(true);
  });
  it('is false once a timed pause has ended', () => {
    expect(isOrdersPausedAt({ ordersPaused: true, ordersPausedUntil: until }, Date.parse(until))).toBe(false);
  });
  it('is false with no pause', () => {
    expect(isOrdersPausedAt({ ordersPaused: false, ordersPausedUntil: null }, 0)).toBe(false);
  });
});

describe('nextPeriodKey / formatPeriodReset', () => {
  it('moves to the next month and rolls the year over at December', () => {
    expect(nextPeriodKey('2026-11')).toBe('2026-12');
    expect(nextPeriodKey('2026-01')).toBe('2026-02');
    expect(nextPeriodKey('2026-12')).toBe('2027-01');
  });
  it('formats the first day of the next month in English and German', () => {
    expect(formatPeriodReset('2026-11', 'en')).toBe('1 December 2026');
    expect(formatPeriodReset('2026-11', 'de')).toBe('1. Dezember 2026');
    expect(formatPeriodReset('2026-12', 'de-DE')).toBe('1. Januar 2027');
  });
});
