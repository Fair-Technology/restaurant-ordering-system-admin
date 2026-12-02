// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import en from '../../public/locales/en/common.json';
import { StaffPage } from './StaffPage';

function translate(key: string, opts?: Record<string, unknown>): string {
  const lookup = (k: string) => k.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], en);
  let value = lookup(key);
  if (value === undefined && typeof opts?.count === 'number') value = lookup(`${key}_${opts.count === 1 ? 'one' : 'other'}`);
  if (typeof value !== 'string') return key;
  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(opts?.[name] ?? ''));
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: translate, i18n: { language: 'en' } }),
}));
vi.mock('../features/layout/usePageTitle', () => ({ usePageTitle: () => {} }));

const m = vi.hoisted(() => ({
  noopMutation: () => [() => ({ unwrap: async () => ({}) }), { isLoading: false }],
  toast: { success: vi.fn(), error: vi.fn() },
  createStaff: vi.fn(),
  updateStaff: vi.fn(),
  resetStaffPassword: vi.fn(),
  deleteStaff: vi.fn(),
  shop: { current: { data: undefined as unknown, isLoading: false, isError: false } },
  staff: { current: { data: undefined as unknown, isLoading: false, isError: false } },
}));
vi.mock('../contexts/ToastContext', () => ({ useToast: () => m.toast }));
vi.mock('../services/api', () => ({
  useGetShopByIdQuery: () => m.shop.current,
  useListStaffQuery: () => m.staff.current,
  useCreateStaffMutation: () => [(...a: unknown[]) => ({ unwrap: () => m.createStaff(...a) }), { isLoading: false }],
  useUpdateStaffMutation: () => [(...a: unknown[]) => ({ unwrap: () => m.updateStaff(...a) }), { isLoading: false }],
  useResetStaffPasswordMutation: () => [(...a: unknown[]) => ({ unwrap: () => m.resetStaffPassword(...a) }), { isLoading: false }],
  useDeleteStaffMutation: () => [(...a: unknown[]) => ({ unwrap: () => m.deleteStaff(...a) }), { isLoading: false }],
}));

const account = (id: string, username: string) => ({
  id,
  username,
  displayName: null,
  role: 'staff',
  isActive: true,
  isLocked: false,
});

const ROLE_PERMISSIONS = { manager: ['view_orders', 'manage_menu', 'manage_staff'], staff: ['view_orders'] };

const setStaff = (over: Record<string, unknown> = {}) => {
  m.staff.current = {
    data: { staff: [account('a1', 'anna')], limit: 5, activeCount: 1, rolePermissions: ROLE_PERMISSIONS, ...over },
    isLoading: false,
    isError: false,
  };
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/shops/s1/staff']}>
      <Routes>
        <Route path="/shops/:shopId/staff" element={<StaffPage />} />
      </Routes>
    </MemoryRouter>,
  );

const fillAndSubmit = () => {
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'bob' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'longenough1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add login' }));
};

beforeEach(() => {
  m.toast.success.mockReset();
  m.toast.error.mockReset();
  m.createStaff.mockReset().mockResolvedValue({});
  m.updateStaff.mockReset().mockResolvedValue({});
  m.resetStaffPassword.mockReset().mockResolvedValue({});
  m.deleteStaff.mockReset().mockResolvedValue({});
  m.shop.current = {
    data: { id: 's1', slug: 'pizza', callerRole: 'owner', callerPermissions: ['manage_staff'] },
    isLoading: false,
    isError: false,
  };
  setStaff();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('StaffPage', () => {
  it('opens the drawer from + New login', () => {
    renderPage();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    expect(screen.getByRole('dialog', { name: 'New login' })).toBeTruthy();
  });

  it('shows the password rule hint in the drawer', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    expect(screen.getByText('At least 8 characters')).toBeTruthy();
  });

  it('explains what the selected role may do, live from rolePermissions', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    expect(screen.getByText('Staff can: handle orders (accept, decline, mark ready and hand over), switch busy mode.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'manager' } });
    expect(screen.getByText('Manager can: handle orders (accept, decline, mark ready and hand over), switch busy mode, edit menu and prices, manage staff logins.')).toBeTruthy();
    expect(screen.queryByText('Staff can: handle orders (accept, decline, mark ready and hand over), switch busy mode.')).toBeNull();
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'staff' } });
    expect(screen.getByText('Staff can: handle orders (accept, decline, mark ready and hand over), switch busy mode.')).toBeTruthy();
    expect(screen.getByText("They can't give refunds.")).toBeTruthy();
  });

  it('follows whatever the server says each role may do', () => {
    setStaff({ rolePermissions: { manager: ['view_audit'], staff: ['manage_stock', 'refund_orders'] } });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    expect(screen.getByText('Staff can: switch dishes on and off (sold out), refund orders.')).toBeTruthy();
    expect(screen.queryByText("They can't give refunds.")).toBeNull();
  });

  it("says they can't give refunds only for a role whose permissions lack refund_orders", () => {
    setStaff({ rolePermissions: { manager: ['manage_menu', 'refund_orders'], staff: ['manage_stock'] } });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    expect(screen.getByText("They can't give refunds.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'manager' } });
    expect(screen.getByText('Manager can: edit menu and prices, refund orders.')).toBeTruthy();
    expect(screen.queryByText("They can't give refunds.")).toBeNull();
  });

  it('shows no explanation line when the role has no permissions', () => {
    setStaff({ rolePermissions: { manager: [], staff: [] } });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    expect(screen.queryByText(/ can: /)).toBeNull();
  });

  it('creates a login with the right body and closes the drawer', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    fillAndSubmit();
    await waitFor(() => expect(m.createStaff).toHaveBeenCalledTimes(1));
    expect(m.createStaff).toHaveBeenCalledWith({
      shopId: 's1',
      body: { username: 'bob', password: 'longenough1', role: 'staff', displayName: null },
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(m.toast.success).toHaveBeenCalledWith('Access created');
  });

  it('shows a username-taken error under the Username field when the server names it', async () => {
    m.createStaff.mockRejectedValue({ data: { errorCode: 'STAFF_USERNAME_TAKEN', field: 'username' } });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    fillAndSubmit();
    const alert = await screen.findByRole('alert');
    expect(alert.id).toBe('staff-username-error');
    expect(screen.getByLabelText('Username').getAttribute('aria-describedby')).toBe('staff-username-error');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('falls back to the single alert when the server names no field', async () => {
    m.createStaff.mockRejectedValue({ data: { errorCode: 'STAFF_USERNAME_TAKEN' } });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    fillAndSubmit();
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not save.');
  });

  it('at the seat limit disables + New login and gives the honest reason', () => {
    setStaff({ limit: 3, activeCount: 3 });
    renderPage();
    expect((screen.getByRole('button', { name: '+ New login' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/limit of 3 logins/).textContent).toBe("You've reached the limit of 3 logins.");
  });

  it('does not disable the button for an unlimited plan (-1)', () => {
    setStaff({ limit: -1, activeCount: 4 });
    renderPage();
    expect((screen.getByRole('button', { name: '+ New login' }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByText(/reached the limit/)).toBeNull();
  });

  it('empty state shows the text and only the single top-right + New login opener', () => {
    setStaff({ staff: [], activeCount: 0 });
    renderPage();
    expect(screen.getByText('No staff logins yet.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '+ New login' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('copies the sign-in address and confirms with a toast', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/pizza/staff`));
    await waitFor(() => expect(m.toast.success).toHaveBeenCalledWith('Address copied'));
  });

  it('shows an error toast when copying fails', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(m.toast.error).toHaveBeenCalledWith("Couldn't copy the address"));
  });

  describe('row actions', () => {
    it('opens a styled dialog naming the account instead of window.confirm', () => {
      const confirm = vi.spyOn(window, 'confirm');
      setStaff({ staff: [{ ...account('a1', 'anna'), displayName: 'Anna K' }] });
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
      const dialog = screen.getByRole('dialog', { name: "Delete Anna K's access?" });
      expect(dialog.textContent).toContain("They won't be able to sign in anymore.");
      expect(confirm).not.toHaveBeenCalled();
      expect(m.deleteStaff).not.toHaveBeenCalled();
    });

    it('confirming deletes the account and shows the deleted toast', async () => {
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
      const dialog = screen.getByRole('dialog');
      fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
      await waitFor(() => expect(m.deleteStaff).toHaveBeenCalledWith({ shopId: 's1', staffId: 'a1' }));
      await waitFor(() => expect(m.toast.success).toHaveBeenCalledWith('Access deleted'));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('closes the dialog and shows the row error when deleting fails', async () => {
      m.deleteStaff.mockRejectedValue({ data: {} });
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
      expect((await screen.findByRole('alert')).textContent).toContain('Could not save.');
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(m.toast.success).not.toHaveBeenCalled();
    });

    it.each([
      ['Cancel button', () => fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))],
      ['Escape', () => fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })],
      ['backdrop click', () => fireEvent.click(screen.getByTestId('delete-staff-backdrop'))],
    ])('cancelling via %s deletes nothing', (_n, cancel) => {
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
      cancel();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(m.deleteStaff).not.toHaveBeenCalled();
      expect(m.toast.success).not.toHaveBeenCalled();
    });

    it('toasts "deactivated" when deactivating an active login', async () => {
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
      await waitFor(() => expect(m.updateStaff).toHaveBeenCalledWith({ shopId: 's1', staffId: 'a1', body: { isActive: false } }));
      await waitFor(() => expect(m.toast.success).toHaveBeenCalledWith('Access deactivated'));
    });

    it('toasts "activated" when activating an inactive login', async () => {
      setStaff({ staff: [{ ...account('a1', 'anna'), isActive: false }], activeCount: 0 });
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Activate' }));
      await waitFor(() => expect(m.toast.success).toHaveBeenCalledWith('Access activated'));
    });

    it('toasts "password changed" after a reset', async () => {
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));
      fireEvent.change(screen.getByLabelText('New password for anna'), { target: { value: 'newpassword1' } });
      fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
      await waitFor(() => expect(m.resetStaffPassword).toHaveBeenCalledWith({ shopId: 's1', staffId: 'a1', body: { password: 'newpassword1' } }));
      await waitFor(() => expect(m.toast.success).toHaveBeenCalledWith('Password changed'));
    });
  });
});
