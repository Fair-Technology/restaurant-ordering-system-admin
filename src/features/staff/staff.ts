// Mirrors rs-backend/src/domain/staff/StaffAccount.ts STAFF_PASSWORD_MIN — keep in sync.
export const STAFF_PASSWORD_MIN = 8;

export interface StaffForm {
  username: string;
  displayName: string;
  password: string;
  role: 'manager' | 'staff';
}

export const EMPTY_STAFF_FORM: StaffForm = { username: '', displayName: '', password: '', role: 'staff' };

export function isStaffFormDirty(form: StaffForm): boolean {
  return (Object.keys(EMPTY_STAFF_FORM) as Array<keyof StaffForm>).some((k) => form[k] !== EMPTY_STAFF_FORM[k]);
}

/** A plan seat limit of null or -1 means unlimited. */
export function staffLimitReached(limit: number | null, activeCount: number): boolean {
  return limit !== null && limit !== -1 && activeCount >= limit;
}
