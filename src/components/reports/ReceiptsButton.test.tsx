// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ToastContext } from '../../contexts/ToastContext';
import { previousReceiptMonthIn, receiptMonthIn } from '../../features/reports/receipts';
import { ReceiptsButton } from './ReceiptsButton';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const report = vi.hoisted(() => ({ current: {} as { data?: unknown; isError?: boolean } }));
const reportArgs = vi.hoisted(() => vi.fn());
vi.mock('../../services/reportsApi', () => ({
  useGetSalesReportQuery: (arg: unknown, opts: unknown) => {
    reportArgs(arg, opts);
    return report.current;
  },
}));

const getArchive = vi.hoisted(() => vi.fn());
vi.mock('../../services/ordersApi', () => ({
  useLazyGetInvoiceArchiveQuery: () => [getArchive, { isFetching: false }],
}));

const saveFile = vi.hoisted(() => vi.fn());
vi.mock('../../features/files/downloadBase64', () => ({ downloadBase64File: saveFile }));

const toastError = vi.fn();
const TZ = 'Europe/Berlin';

type Role = Parameters<typeof ReceiptsButton>[0]['callerRole'];
const ui = (callerRole: Role) => (
    <ToastContext.Provider value={{ success: vi.fn(), error: toastError }}>
      <div>
        <span data-testid="outside">outside</span>
        <ReceiptsButton shopId="s1" timeZone={TZ} callerRole={callerRole} />
      </div>
    </ToastContext.Provider>
);
const renderButton = (...args: [Role] | []) => render(ui(args.length ? args[0] : 'owner'));

const trigger = () => screen.getByRole('button', { name: 'reports.receipts.button' });
const open = () => fireEvent.click(trigger());
const monthInput = () => screen.getByLabelText('reports.receipts.month') as HTMLInputElement;
const ordersIn = (orderCount: number) => ({ data: { totals: { orderCount } } });

beforeEach(() => {
  report.current = {};
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ReceiptsButton', () => {
  it('is only visible to the owner', () => {
    renderButton('owner');
    expect(screen.queryByRole('button', { name: 'reports.receipts.button' })).not.toBeNull();
    cleanup();
    for (const role of ['manager', 'staff', 'superadmin', undefined] as const) {
      const { container } = renderButton(role);
      expect(screen.queryByRole('button', { name: 'reports.receipts.button' })).toBeNull();
      expect(container.querySelector('button')).toBeNull();
      cleanup();
    }
  });

  it('opens a labelled panel with the month input, hint and download button', () => {
    renderButton();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    open();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: 'reports.receipts.panelTitle' })).toBeTruthy();
    expect(screen.getByText('reports.receipts.panelTitle')).toBeTruthy();
    expect(monthInput().type).toBe('month');
    expect(screen.getByText('reports.receipts.hint')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'reports.receipts.download' })).toBeTruthy();
  });

  it('only runs the last-month check once the panel is open', () => {
    renderButton();
    expect(reportArgs.mock.calls.at(-1)?.[1]).toEqual({ skip: true });
    open();
    expect(reportArgs.mock.calls.at(-1)?.[1]).toEqual({ skip: false });
    expect(reportArgs.mock.calls.at(-1)?.[0]).toMatchObject({ shopId: 's1' });
  });

  it('defaults to the previous month while the check is loading', () => {
    renderButton();
    open();
    expect(monthInput().value).toBe(previousReceiptMonthIn(TZ, new Date()));
  });

  it('keeps the previous month when last month had orders', () => {
    report.current = ordersIn(12);
    renderButton();
    open();
    expect(monthInput().value).toBe(previousReceiptMonthIn(TZ, new Date()));
  });

  it('switches to the current month when last month had no orders', () => {
    report.current = ordersIn(0);
    renderButton();
    open();
    expect(monthInput().value).toBe(receiptMonthIn(TZ, new Date()));
  });

  it('keeps the previous month default when the check errors', () => {
    report.current = { isError: true };
    renderButton();
    open();
    expect(monthInput().value).toBe(previousReceiptMonthIn(TZ, new Date()));
  });

  it('never overrides a month the user already picked', () => {
    const { rerender } = renderButton();
    open();
    fireEvent.change(monthInput(), { target: { value: '2025-03' } });
    report.current = ordersIn(0); // the check resolves afterwards
    rerender(ui('owner'));
    expect(monthInput().value).toBe('2025-03');
  });

  it('closes on Escape and returns focus to the trigger', () => {
    renderButton();
    open();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('closes on an outside click, but not on a click inside the panel', () => {
    renderButton();
    open();
    fireEvent.mouseDown(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeNull();
    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  describe('responsive positioning', () => {
    const rectWith = (right: number) => {
      const left = right - 80;
      return { top: 20, bottom: 40, left, right, width: 80, height: 20, x: left, y: 20, toJSON: () => ({}) };
    };
    const place = (innerWidth: number, right: number) => {
      vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(innerWidth);
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rectWith(right) as DOMRect);
      renderButton();
      open();
      const dialog = screen.getByRole('dialog');
      return { left: parseFloat(dialog.style.left), width: parseFloat(dialog.style.width) };
    };
    afterEach(() => vi.restoreAllMocks());

    it.each([
      [320, 300],
      [375, 355],
      [414, 394],
    ])('keeps the panel fully on-screen with 12px margins at %ipx wide', (innerWidth, right) => {
      const { left, width } = place(innerWidth, right);
      expect(left).toBeGreaterThanOrEqual(12);
      expect(left + width).toBeLessThanOrEqual(innerWidth - 12);
    });

    it('stays anchored under the trigger on a wide desktop viewport', () => {
      const { left, width } = place(1280, 1260);
      expect(width).toBe(320);
      expect(left).toBe(1260 - 320);
    });
  });

  describe('download', () => {
    const click = async () => {
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'reports.receipts.download' }));
      });
    };
    const rejecting = (status: number) =>
      getArchive.mockReturnValue({ unwrap: () => Promise.reject({ status }) });

    it('saves the ZIP for the chosen month', async () => {
      getArchive.mockReturnValue({
        unwrap: () => Promise.resolve({ fileName: 'r.zip', contentBase64: 'QQ==', contentType: 'application/zip' }),
      });
      renderButton();
      open();
      fireEvent.change(monthInput(), { target: { value: '2026-02' } });
      await click();
      expect(getArchive).toHaveBeenCalledWith({ shopId: 's1', month: '2026-02' });
      expect(saveFile).toHaveBeenCalledWith('r.zip', 'QQ==', 'application/zip');
      expect(screen.queryByRole('status')).toBeNull();
    });

    it('says so when the month has no documents (404)', async () => {
      rejecting(404);
      renderButton();
      open();
      await click();
      await waitFor(() => expect(screen.getByRole('status').textContent).toBe('reports.receipts.empty'));
      expect(toastError).not.toHaveBeenCalled();
      expect(saveFile).not.toHaveBeenCalled();
    });

    it('says so when the caller is not the owner (403)', async () => {
      rejecting(403);
      renderButton();
      open();
      await click();
      await waitFor(() => expect(screen.getByRole('status').textContent).toBe('reports.receipts.forbidden'));
      expect(toastError).not.toHaveBeenCalled();
    });

    it('toasts any other failure', async () => {
      rejecting(500);
      renderButton();
      open();
      await click();
      await waitFor(() => expect(toastError).toHaveBeenCalledWith('reports.receipts.downloadFailed'));
      expect(screen.queryByRole('status')).toBeNull();
    });
  });
});
