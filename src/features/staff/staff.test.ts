import { describe, expect, it } from 'vitest';
import { EMPTY_STAFF_FORM, STAFF_PASSWORD_MIN, isStaffFormDirty, staffLimitReached } from './staff';

describe('staff', () => {
  it('mirrors the backend password minimum', () => {
    expect(STAFF_PASSWORD_MIN).toBe(8);
  });
  it('detects a dirty form', () => {
    expect(isStaffFormDirty(EMPTY_STAFF_FORM)).toBe(false);
    expect(isStaffFormDirty({ ...EMPTY_STAFF_FORM, username: 'a' })).toBe(true);
  });
  it('treats null and -1 as unlimited', () => {
    expect(staffLimitReached(null, 5)).toBe(false);
    expect(staffLimitReached(-1, 5)).toBe(false);
    expect(staffLimitReached(3, 2)).toBe(false);
    expect(staffLimitReached(3, 3)).toBe(true);
  });
});
