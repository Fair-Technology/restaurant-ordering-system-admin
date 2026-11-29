// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClosuresCard } from './ClosuresCard';
import en from '../../../public/locales/en/common.json';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const v = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], en);
      return typeof v === 'string' ? v.replace(/\{\{(\w+)\}\}/g, (_, k) => String(opts?.[k])) : key;
    },
    i18n: { language: 'en' },
  }),
}));
vi.mock('../../services/api', () => ({
  useUpdateShopMutation: () => [vi.fn(() => ({ unwrap: () => Promise.resolve({}) })), { isLoading: false }],
}));

afterEach(cleanup);

const shop = { id: 's1', timezone: 'Europe/Berlin', closures: [] };
const renderCard = () => {
  const onDirtyChange = vi.fn();
  render(
    <MemoryRouter>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <ClosuresCard shop={shop as any} onRefetch={vi.fn()} onDirtyChange={onDirtyChange} />
    </MemoryRouter>,
  );
  return onDirtyChange;
};
const addClosure = () => {
  fireEvent.change(screen.getByLabelText(en.shops.closuresDateLabel), { target: { value: '2099-01-05' } });
  fireEvent.click(screen.getByRole('button', { name: en.shops.closuresAdd }));
};

describe('ClosuresCard unsaved state', () => {
  it('is dirty after adding a closure and clean after removing it again', () => {
    const onDirtyChange = renderCard();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    addClosure();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByText('Not saved yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: en.shops.closuresRemove }));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByText('Not saved yet')).toBeNull();
  });

  it('is clean after saving', async () => {
    const onDirtyChange = renderCard();
    addClosure();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: en.shops.closuresSave }));
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));
  });
});
