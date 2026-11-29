// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NewEmpty } from './NewEmpty';
import { boardColumns } from '../../features/orders/orderView';

const en = JSON.parse(readFileSync('public/locales/en/common.json', 'utf-8')) as Record<string, unknown>;
const de = JSON.parse(readFileSync('public/locales/de/common.json', 'utf-8')) as Record<string, unknown>;
const lookup = (key: string): string => {
  const value = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], en);
  return typeof value === 'string' ? value : key;
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => lookup(key), i18n: { language: 'en' } }),
}));

afterEach(cleanup);

describe('NewEmpty', () => {
  it('sound on: keeps the sound promise and shows no button', () => {
    render(<NewEmpty soundOn soundEnabling={false} onTurnSoundOn={vi.fn()} />);
    expect(screen.getByText(/you'll hear a sound as soon as one arrives/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('sound off: says so and offers Turn sound on, which runs the shared handler', () => {
    const onTurnSoundOn = vi.fn();
    render(<NewEmpty soundOn={false} soundEnabling={false} onTurnSoundOn={onTurnSoundOn} />);
    expect(screen.getByText(/Sound is off\. You won't hear new orders\./)).toBeTruthy();
    expect(screen.queryByText(/you'll hear a sound/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }));
    expect(onTurnSoundOn).toHaveBeenCalledTimes(1);
  });

  it('sound off while enabling: button is disabled and swallows clicks', () => {
    const onTurnSoundOn = vi.fn();
    render(<NewEmpty soundOn={false} soundEnabling onTurnSoundOn={onTurnSoundOn} />);
    const btn = screen.getByRole('button', { name: 'Turn sound on' }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    fireEvent.click(btn);
    expect(onTurnSoundOn).not.toHaveBeenCalled();
  });

  it('board still drops an empty New column', () => {
    expect(boardColumns([]).map((c) => c.key)).not.toContain('new');
  });

  it('EN and DE carry the new keys', () => {
    const live = (o: Record<string, unknown>) => (o.orders as { live: Record<string, string> }).live;
    for (const o of [en, de]) {
      expect(live(o).emptyNewSoundOff).toBeTruthy();
      expect(live(o).turnSoundOn).toBeTruthy();
    }
  });
});
