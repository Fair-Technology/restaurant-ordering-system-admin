// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { CategoryDto, GetShopResultDto, ProductDto } from '../../services/api';
import { ToastContext } from '../../contexts/ToastContext';
import { AddComboPanel } from './AddComboPanel';

const nav = vi.hoisted(() => ({
  shouldBlock: null as null | (() => boolean),
  proceed: vi.fn(),
  reset: vi.fn(),
}));
vi.mock('react-router-dom', () => ({
  useBlocker: (fn: () => boolean) => {
    nav.shouldBlock = fn;
    return { state: 'unblocked', proceed: nav.proceed, reset: nav.reset };
  },
}));

// Keys resolve to themselves (with the name appended where one is passed)
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, vars?: { name?: string }) => (vars?.name ? `${key}:${vars.name}` : key),
    i18n: { language: 'en' },
  }),
}));
// The real picker opens a crop dialog; a stand-in that "picks" a photo keeps these tests about the combo form
vi.mock('../menu/DishPhotoField', () => ({
  DishPhotoField: ({ imageFile, setImageFile, label, requiredNote }: { imageFile: File | null; setImageFile: (f: File) => void; label: string; requiredNote: string }) => (
    <div data-testid="photo-field">
      <span>{label}</span>
      <span>{requiredNote}</span>
      <span>{imageFile ? 'has photo' : 'no photo'}</span>
      <button type="button" onClick={() => setImageFile(new File(['x'], 'combo.jpg', { type: 'image/jpeg' }))}>pick photo</button>
    </div>
  ),
}));

const createCombo = vi.hoisted(() => vi.fn());
const uploadImage = vi.hoisted(() => vi.fn());
const updateAvailability = vi.hoisted(() => vi.fn());
vi.mock('../../services/combosApi', async (orig) => ({
  ...(await orig<typeof import('../../services/combosApi')>()),
  useCreateComboMutation: () => [createCombo, { isLoading: false }],
}));
vi.mock('../../services/api', async (orig) => ({
  ...(await orig<typeof import('../../services/api')>()),
  useUpdateProductAvailabilityMutation: () => [updateAvailability, { isLoading: false }],
}));
vi.mock('../../features/menu/useUploadProductImage', () => ({ useUploadProductImage: () => uploadImage }));

const products = [
  { id: 'd1', name: 'Pasta', price: 900, categories: [{ id: 'c1', name: 'Mains' }] },
  { id: 'd2', name: 'Pizza', price: 1000, categories: [{ id: 'c1', name: 'Mains' }] },
] as unknown as ProductDto[];
const toast = { success: vi.fn(), error: vi.fn() };
const onDone = vi.fn();
const onClose = vi.fn();
const shopWith = (over: Record<string, unknown> = {}) => ({ id: 's1', currency: 'EUR', countryCode: 'AT', ...over }) as unknown as GetShopResultDto;
const categories = [{ id: 'c1', name: 'Combos' }] as unknown as CategoryDto[];

function setup(shop = shopWith()) {
  render(
    <ToastContext.Provider value={toast}>
      <AddComboPanel shop={shop} shopId="s1" products={products} categories={categories} onDone={onDone} onClose={onClose} />
    </ToastContext.Provider>,
  );
}
const goTo = (name: string) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^combos\\.sections\\.${name}`) }));
const navButton = (name: string) => screen.getByRole('button', { name: new RegExp(`^combos\\.sections\\.${name}`) });
const primary = () => screen.getByRole('button', { name: /^combos\.(create|add\.requiredLeft|retryPhotoUpload)/ }) as HTMLButtonElement;
const press = () => fireEvent.click(primary());
const pickDishes = (...names: RegExp[]) => {
  fireEvent.click(screen.getAllByRole('button', { name: 'combos.addDishes' })[0]);
  const dialog = screen.getByRole('dialog');
  names.forEach((n) => fireEvent.click(within(dialog).getByRole('checkbox', { name: n })));
  fireEvent.click(within(dialog).getByRole('button', { name: 'combos.picker.done' }));
};
const fillBasics = () => {
  fireEvent.change(screen.getByLabelText(/^combos\.name/), { target: { value: 'Lunch' } });
  fireEvent.change(screen.getByLabelText(/^combos\.price/), { target: { value: '12,00' } });
  fireEvent.change(screen.getByLabelText(/^combos\.category/), { target: { value: 'c1' } });
};
function fillNewCombo() {
  fillBasics();
  goTo('choices');
  fireEvent.change(screen.getByLabelText('combos.groupNameTranslated'), { target: { value: 'Group 1' } });
  pickDishes(/Pasta/);
}

beforeEach(() => {
  createCombo.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({ id: 'new1' }) });
  updateAvailability.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({}) });
  uploadImage.mockReset().mockResolvedValue({ id: 'img1', url: 'https://img/1.jpg' });
  toast.success.mockReset();
  toast.error.mockReset();
  onDone.mockReset();
  onClose.mockReset();
});
afterEach(cleanup);

describe('AddComboPanel — photo is optional, turning on needs one', () => {
  it('creates a combo without a photo: saved off, never switched on, told so', async () => {
    setup();
    fillNewCombo();
    press();
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(createCombo).toHaveBeenCalledTimes(1);
    expect(createCombo.mock.calls[0][0].body.isAvailable).toBe(false);
    expect(createCombo.mock.calls[0][0].body.groups[0]).toMatchObject({ name: 'Group 1', productIds: ['d1'] });
    expect(uploadImage).not.toHaveBeenCalled();
    expect(updateAvailability).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith('combos.savedOffNoPhoto:Lunch');
    expect(toast.success).not.toHaveBeenCalledWith('combos.saved');
  });

  it('creates a combo with a photo, uploads it, then switches it on', async () => {
    setup();
    fillNewCombo();
    goTo('basics');
    fireEvent.click(screen.getByRole('button', { name: 'pick photo' }));
    press();
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(createCombo.mock.calls[0][0].body.isAvailable).toBe(false);
    expect(uploadImage).toHaveBeenCalledWith('s1', 'new1', expect.any(File));
    expect(updateAvailability).toHaveBeenCalledWith({ productId: 'new1', body: { shopId: 's1', isAvailable: true } });
    expect(uploadImage.mock.invocationCallOrder[0]).toBeLessThan(updateAvailability.mock.invocationCallOrder[0]);
    expect(toast.success).toHaveBeenCalledWith('combos.saved');
  });

  it('a failed switch-on leaves the combo created and off; a second press retries without creating again', async () => {
    updateAvailability.mockReturnValueOnce({ unwrap: () => Promise.reject({ status: 409, data: { error: 'x', code: 'COMBO_IMAGE_REQUIRED_TO_ENABLE' } }) });
    setup();
    fillNewCombo();
    goTo('basics');
    fireEvent.click(screen.getByRole('button', { name: 'pick photo' }));
    press();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('combos.enableNeedsPhoto:Lunch'));
    expect(onDone).not.toHaveBeenCalled();
    expect(createCombo).toHaveBeenCalledTimes(1);
    press();
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(createCombo).toHaveBeenCalledTimes(1);
    expect(updateAvailability).toHaveBeenCalledTimes(2);
  });

  it('a failed photo upload keeps the panel open with the banner and retries only the upload', async () => {
    uploadImage.mockRejectedValueOnce(new Error('boom'));
    setup();
    fillNewCombo();
    goTo('basics');
    fireEvent.click(screen.getByRole('button', { name: 'pick photo' }));
    press();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('combos.photoUploadFailed'));
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByText('combos.createdWithoutPhoto')).toBeTruthy();
    press();
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(createCombo).toHaveBeenCalledTimes(1);
  });

  it('labels the photo as optional, not "Required"', () => {
    setup();
    const field = within(screen.getByTestId('photo-field'));
    expect(field.queryByText(/required/i)).toBeNull();
    expect(field.getByText('combos.photoNote')).toBeTruthy();
  });
});

describe('AddComboPanel — behaves like Add dish', () => {
  it('the primary button is never disabled, even on an empty form', () => {
    setup();
    expect(primary().disabled).toBe(false);
    expect(primary().textContent).toBe('combos.add.requiredLeft');
    expect(createCombo).not.toHaveBeenCalled();
  });

  it('pressing it on an empty form shows every inline error and lands on basics, counting what is required', () => {
    setup();
    goTo('choices');
    press();
    // jumps to the first incomplete section: basics
    expect(screen.getByLabelText(/^combos\.name/)).toBeTruthy();
    const errors = screen.getAllByRole('alert').map((a) => a.textContent);
    expect(errors).toEqual(['combos.add.errors.name', 'combos.add.errors.price', 'combos.add.errors.category']);
    expect(navButton('basics').textContent).toContain('combos.nav.requiredLeft');
    expect(navButton('basics').textContent).not.toContain('photoMissing');
    goTo('choices');
    expect(screen.getByRole('alert').textContent).toBe('combos.add.errors.choices');
    expect(createCombo).not.toHaveBeenCalled();
  });

  it('shows no errors before the first press', () => {
    setup();
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
  });

  it('with only Basics filled, pressing jumps to choices and shows its error', () => {
    setup();
    fillBasics();
    press();
    expect(screen.getByRole('alert').textContent).toBe('combos.add.errors.choices');
    expect(screen.queryByLabelText(/^combos\.name/)).toBeNull();
    expect(navButton('basics').textContent).toContain('combos.nav.complete');
    expect(createCombo).not.toHaveBeenCalled();
  });

  it('marks name, price and category Required; description keeps its own label', () => {
    setup();
    expect(screen.getByLabelText('combos.name · combos.add.requiredBadge')).toBeTruthy();
    expect(screen.getByLabelText('combos.price · combos.add.requiredBadge')).toBeTruthy();
    expect(screen.getByLabelText('combos.category · combos.add.requiredBadge')).toBeTruthy();
    expect(screen.getByLabelText('combos.description')).toBeTruthy();
  });

  it('has no switch anywhere, in any section', () => {
    setup();
    for (const s of ['basics', 'choices', 'tax', 'availability']) {
      goTo(s);
      expect(screen.queryAllByRole('switch')).toHaveLength(0);
    }
    expect(screen.queryByText('combos.menuOn')).toBeNull();
    expect(screen.queryByText('combos.menuOff')).toBeNull();
  });

  it('never shows "saved"/"unsaved" footer text before the combo exists', () => {
    setup();
    expect(screen.queryByText('combos.editor.allSaved')).toBeNull();
    expect(screen.queryByText('combos.editor.unsaved')).toBeNull();
    fillBasics();
    expect(screen.queryByText('combos.editor.allSaved')).toBeNull();
    expect(screen.queryByText('combos.editor.unsaved')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('Availability never says "On the menu" before creation; it follows the photo', () => {
    setup();
    expect(navButton('availability').textContent).toContain('combos.nav.offNoPhoto');
    expect(navButton('availability').textContent).not.toContain('combos.nav.onMenu');
    fireEvent.click(screen.getByRole('button', { name: 'pick photo' }));
    expect(navButton('availability').textContent).toContain('combos.nav.willSwitchOn');
    expect(navButton('availability').textContent).not.toContain('combos.nav.onMenu');
    goTo('availability');
    expect(screen.queryByText('combos.available')).toBeNull();
  });

  it('shows Create combo once complete, no delete button, and Cancel closes without asking', () => {
    setup();
    fillNewCombo();
    expect(primary().textContent).toBe('combos.create');
    expect(screen.queryByRole('button', { name: 'combos.deleteCombo' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'combos.cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the leave guard: untouched does not block, partly filled does, and creating skips it', async () => {
    setup();
    expect(nav.shouldBlock!()).toBe(false);
    fillNewCombo();
    expect(nav.shouldBlock!()).toBe(true);
    press();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(nav.shouldBlock!()).toBe(false);
  });
});
