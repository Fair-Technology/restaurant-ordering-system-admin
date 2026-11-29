// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DeliveryCard } from './DeliveryCard';
import en from '../../../public/locales/en/common.json';
import de from '../../../public/locales/de/common.json';

const h = vi.hoisted(() => ({
  lang: 'en',
  dicts: {} as Record<string, unknown>,
  update: vi.fn(),
}));
h.dicts = { en, de };

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const v = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], h.dicts[h.lang]);
      return typeof v === 'string' ? v.replace(/\{\{(\w+)\}\}/g, (_, k) => String(opts?.[k])) : key;
    },
    i18n: { language: h.lang },
  }),
}));
vi.mock('../../services/ordersApi', () => ({
  useUpdateOrderSettingsMutation: () => [h.update, { isLoading: false }],
}));

function renderZones(zones: { postcode: string; feeCents: number; minOrderCents: number }[], delivery = true) {
  const shop = {
    id: 's1',
    countryCode: 'DE',
    currency: 'EUR',
    orderSettings: { delivery, deliveryZones: zones },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  render(<DeliveryCard shop={shop as any} refs={undefined} onRefetch={vi.fn()} onDirtyChange={vi.fn()} />);
}

function renderCard(postcode: string) {
  renderZones([{ postcode, feeCents: 250, minOrderCents: 1500 }]);
}

afterEach(() => {
  cleanup();
  h.update.mockReset();
  h.lang = 'en';
});

function expectDistinctInputs(fee: string, min: string, postcode: string) {
  const feeInput = screen.getByLabelText(fee);
  const minInput = screen.getByLabelText(min);
  const postcodeInput = screen.getByLabelText(postcode);
  for (const el of [feeInput, minInput, postcodeInput]) expect(el.tagName).toBe('INPUT');
  expect(feeInput).not.toBe(minInput);
  expect(feeInput).not.toBe(postcodeInput);
  expect(minInput).not.toBe(postcodeInput);
}

describe('DeliveryCard input labels', () => {
  it('names fee and min-order inputs per postcode (en)', () => {
    h.lang = 'en';
    renderCard('12345');
    expectDistinctInputs('Delivery fee for postcode 12345', 'Minimum order for postcode 12345', 'Postcode');
  });

  it('names fee and min-order inputs per postcode (de)', () => {
    h.lang = 'de';
    renderCard('12345');
    expectDistinctInputs('Liefergebühr für Postleitzahl 12345', 'Mindestbestellwert für Postleitzahl 12345', 'Postleitzahl');
  });

  it('falls back to the new-postcode name when the postcode is empty', () => {
    h.lang = 'en';
    renderCard('');
    expect(screen.getByLabelText('Delivery fee for postcode new postcode').tagName).toBe('INPUT');
    expect(screen.getByLabelText('Minimum order for postcode new postcode').tagName).toBe('INPUT');
  });
});

const zoneOf = (postcode: string, feeCents = 0, minOrderCents = 0) => ({ postcode, feeCents, minOrderCents });
const saveButton = () => screen.getByRole('button', { name: 'Save' });

describe('DeliveryCard validation', () => {
  it('starts a new row neutral and explains the error after blur', () => {
    renderZones([]);
    fireEvent.click(screen.getByText('Add postcode'));
    const input = screen.getByLabelText('Postcode');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.className).not.toContain('border-[#b42318]');
    expect(screen.queryByText('Enter a 5-digit postcode.')).toBeNull();
    fireEvent.blur(input);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const err = document.getElementById(input.getAttribute('aria-describedby') ?? '');
    expect(err?.textContent).toBe('Enter a 5-digit postcode.');
  });

  it('uses the German wording', () => {
    h.lang = 'de';
    renderZones([zoneOf('12')]);
    fireEvent.blur(screen.getByLabelText('Postleitzahl'));
    expect(screen.getByText('Bitte eine 5-stellige Postleitzahl eingeben.')).toBeTruthy();
  });

  it('flags a repeated postcode on the second row', () => {
    renderZones([zoneOf('10115'), zoneOf('10115')]);
    const inputs = screen.getAllByLabelText('Postcode');
    fireEvent.blur(inputs[1]);
    expect(screen.getByText('This postcode is already in the list.')).toBeTruthy();
    expect(inputs[0].getAttribute('aria-invalid')).toBeNull();
  });

  it('flags a fee and minimum order above the caps at once', () => {
    renderZones([zoneOf('10115', 10_001, 100_001)]);
    const fee = screen.getByLabelText('Delivery fee for postcode 10115');
    const min = screen.getByLabelText('Minimum order for postcode 10115');
    expect(fee.getAttribute('aria-invalid')).toBe('true');
    expect(min.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(fee.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Enter a fee of at most €100.00.');
    expect(document.getElementById(min.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Enter a minimum order of at most €1,000.00.',
    );
  });

  it('does not flag amounts exactly at the caps', () => {
    renderZones([zoneOf('10115', 10_000, 100_000)]);
    expect(screen.getByLabelText('Delivery fee for postcode 10115').getAttribute('aria-invalid')).toBeNull();
  });

  it('keeps Save enabled but saves nothing and focuses the first invalid field', () => {
    renderZones([zoneOf('10115'), zoneOf('12')]);
    expect(saveButton().hasAttribute('disabled')).toBe(false);
    fireEvent.click(saveButton());
    expect(h.update).not.toHaveBeenCalled();
    const second = screen.getAllByLabelText('Postcode')[1];
    expect(document.activeElement).toBe(second);
    expect(screen.getByText('Enter a 5-digit postcode.')).toBeTruthy();
  });

  it('focuses the fee when the postcode is fine but the fee is too high', () => {
    renderZones([zoneOf('10115', 20_000)]);
    fireEvent.click(saveButton());
    expect(document.activeElement).toBe(screen.getByLabelText('Delivery fee for postcode 10115'));
  });

  it('turns the no-postcodes banner into an alert and focuses Add postcode', () => {
    renderZones([]);
    const banner = screen.getByText(/Add at least one postcode/);
    expect(banner.getAttribute('role')).toBeNull();
    fireEvent.click(saveButton());
    expect(h.update).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toMatch(/Add at least one postcode/);
    expect(document.activeElement).toBe(screen.getByText('Add postcode'));
  });

  it('saves once the errors are fixed', () => {
    h.update.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    renderZones([zoneOf('12', 250, 1500)]);
    fireEvent.click(saveButton());
    expect(h.update).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Postcode'), { target: { value: '10115' } });
    fireEvent.click(saveButton());
    expect(h.update).toHaveBeenCalledTimes(1);
    expect(h.update).toHaveBeenCalledWith({
      shopId: 's1',
      body: { delivery: true, deliveryHours: null, deliveryZones: [{ postcode: '10115', feeCents: 250, minOrderCents: 1500 }] },
    });
  });
});
