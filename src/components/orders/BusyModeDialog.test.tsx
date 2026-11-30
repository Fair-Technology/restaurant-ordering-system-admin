// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BusyModeDialog } from './BusyModeDialog';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}|${Object.values(opts).join('|')}` : key),
  }),
}));

const mutate = vi.fn();
let failure: unknown = null;
vi.mock('../../services/ordersApi', () => ({
  useSetBusyModeMutation: () => [(arg: unknown) => ({
    unwrap: async () => {
      mutate(arg);
      if (failure) throw failure;
    },
  })],
}));

const prep = { collection: 20, delivery: 45, dine_in: 20 };

function setup(over: Partial<Parameters<typeof BusyModeDialog>[0]> = {}) {
  const onClose = vi.fn();
  const onConfirmed = vi.fn();
  render(
    <BusyModeDialog
      shopId="s1"
      wasActive={false}
      defaultMinutes={20}
      prepMinutes={prep}
      offersDelivery
      offersDineIn
      onClose={onClose}
      onConfirmed={onConfirmed}
      {...over}
    />,
  );
  return { onClose, onConfirmed };
}

const input = () => screen.getByLabelText('orders.busyDialog.fieldLabel') as HTMLInputElement;
const type = (v: string) => fireEvent.change(input(), { target: { value: v } });
const confirm = () => fireEvent.click(screen.getByRole('button', { name: 'orders.busyDialog.confirm' }));

describe('BusyModeDialog', () => {
  beforeEach(() => {
    mutate.mockReset();
    failure = null;
  });
  afterEach(cleanup);

  it('renders an accessible dialog with the default prefilled', () => {
    setup();
    const dialog = screen.getByRole('dialog', { name: 'orders.busyDialog.title' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(input().value).toBe('20');
    expect(input().type).toBe('number');
  });

  it('updates the preview as the value changes and respects offered modes', () => {
    setup({ offersDineIn: false });
    expect(screen.getByText(/orders\.busyDialog\.preview\|.*modeCollection\|40/)).toBeTruthy();
    type('30');
    const text = screen.getByText(/orders\.busyDialog\.preview/).textContent!;
    expect(text).toContain('modeCollection|50');
    expect(text).toContain('modeDelivery|75');
    expect(text).not.toContain('modeDineIn');
  });

  it('caps the promised time at 240', () => {
    setup({ prepMinutes: { collection: 200, delivery: 45, dine_in: 20 } });
    type('120');
    expect(screen.getByText(/orders\.busyDialog\.preview/).textContent).toContain('modeCollection|240');
  });

  it('Cancel and Escape close without calling the mutation', () => {
    const { onClose } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(mutate).not.toHaveBeenCalled();
  });

  it.each(['0', '', '121', 'abc', '5.5'])('rejects %j client-side', (v) => {
    setup();
    type(v);
    confirm();
    expect(screen.getByRole('alert').textContent).toBe('orders.busyDialog.rangeError');
    expect(input().getAttribute('aria-describedby')).toBeTruthy();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('switches on with the typed minutes', async () => {
    const { onConfirmed } = setup();
    type('30');
    confirm();
    await waitFor(() => expect(onConfirmed).toHaveBeenCalled());
    expect(mutate.mock.calls).toEqual([[{ shopId: 's1', on: true, minutes: 30 }]]);
  });

  it('switches off then on when already busy', async () => {
    const { onConfirmed } = setup({ wasActive: true });
    type('45');
    confirm();
    await waitFor(() => expect(onConfirmed).toHaveBeenCalled());
    expect(mutate.mock.calls).toEqual([[{ shopId: 's1', on: false }], [{ shopId: 's1', on: true, minutes: 45 }]]);
  });

  it('shows the server message under the field when the mutation fails', async () => {
    failure = { status: 400, data: { error: 'busyExtraMinutes must be a whole number between 5 and 120', field: 'minutes' } };
    const { onConfirmed } = setup();
    confirm();
    expect((await screen.findByRole('alert')).textContent).toBe('busyExtraMinutes must be a whole number between 5 and 120');
    expect(onConfirmed).not.toHaveBeenCalled();
  });

  it('focuses the dialog and wraps Tab from the last element to the first', () => {
    setup();
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    const confirmBtn = screen.getByRole('button', { name: 'orders.busyDialog.confirm' });
    confirmBtn.focus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'common.close' }));
  });
});
