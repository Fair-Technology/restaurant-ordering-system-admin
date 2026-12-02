// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { SettingsSectionNav, type SectionNavItem } from './SettingsSectionNav';

afterEach(cleanup);

const renderNav = (sections: SectionNavItem[]) =>
  render(<SettingsSectionNav label="nav" sections={sections} activeKey="a" onSelect={() => {}} />);
const nav = () => screen.getByRole('navigation', { name: 'nav' });

describe('SettingsSectionNav scroll strip', () => {
  it('is a positioning context so sr-only status spans stay clipped and do not widen the page', () => {
    renderNav([{ key: 'a', title: 'A', status: 'Done' }]);
    const ul = nav().querySelector('ul')!;
    expect(ul.className).toContain('overflow-x-auto');
    expect(ul.className.split(/\s+/)).toContain('relative');
  });
});

describe('SettingsSectionNav groups', () => {
  it('renders no headings or dividers when no item has a group', () => {
    renderNav([{ key: 'a', title: 'A' }, { key: 'b', title: 'B' }]);
    expect(within(nav()).queryAllByRole('heading')).toHaveLength(0);
    expect(screen.queryAllByTestId('section-nav-divider')).toHaveLength(0);
  });

  it('renders one heading per group change, with no divider before the first group', () => {
    renderNav([
      { key: 'a', title: 'A', group: 'G1' },
      { key: 'b', title: 'B', group: 'G2' },
      { key: 'c', title: 'C', group: 'G3' },
    ]);
    expect(within(nav()).getAllByRole('heading').map((h) => h.textContent)).toEqual(['G1', 'G2', 'G3']);
    expect(screen.getAllByTestId('section-nav-divider')).toHaveLength(2);
    const first = nav().querySelector('ul')!.firstElementChild!;
    expect(first.getAttribute('data-testid')).not.toBe('section-nav-divider');
  });

  it('renders a single heading for consecutive items sharing a group; headings are not buttons', () => {
    renderNav([
      { key: 'a', title: 'A', group: 'G1' },
      { key: 'b', title: 'B', group: 'G1' },
      { key: 'c', title: 'C', group: 'G1' },
    ]);
    expect(within(nav()).getAllByRole('heading')).toHaveLength(1);
    expect(screen.queryAllByTestId('section-nav-divider')).toHaveLength(0);
    expect(within(nav()).getAllByRole('button')).toHaveLength(3);
  });
});

describe('SettingsSectionNav needsAction badge', () => {
  it('renders an accessible "!" badge only on items with needsAction', () => {
    renderNav([{ key: 'a', title: 'A', needsAction: true }, { key: 'b', title: 'B' }, { key: 'c', title: 'C', needsAction: false }]);
    const [a, b, c] = within(nav()).getAllByRole('button');
    const badge = within(a).getByRole('img');
    expect(badge.getAttribute('aria-label')).toBe('legal.needsAction');
    expect(badge.querySelector('[aria-hidden="true"]')?.textContent).toBe('!');
    expect(within(b).queryByRole('img')).toBeNull();
    expect(within(c).queryByRole('img')).toBeNull();
  });
});

describe('SettingsSectionNav desktop panel styling', () => {
  it('keeps status text in the DOM for screen readers, visually hidden', () => {
    renderNav([{ key: 'a', title: 'A', status: 'Some status' }]);
    const status = screen.getByText('Some status');
    expect(status.className).toContain('sr-only');
    expect(within(nav()).getByRole('button').contains(status)).toBe(true);
  });

  it('gives the active item the dark classes and the inactive one not', () => {
    renderNav([{ key: 'a', title: 'A' }, { key: 'b', title: 'B' }]);
    const [a, b] = within(nav()).getAllByRole('button');
    expect(a.className).toContain('bg-ink');
    expect(a.className).toContain('text-white');
    expect(a.className).toContain('focus-visible:outline-white');
    expect(b.className).not.toContain('bg-ink');
    expect(b.className).not.toContain('text-white');
    expect(b.className).toContain('focus-visible:outline-ink');
    expect(a.className).toContain('md:bg-sand');
    expect(a.className).toContain('md:text-ink');
    expect(a.className).toContain('md:focus-visible:outline-ink');
    expect(b.className).not.toContain('md:bg-sand');
  });

  it('uses plain white text for an active danger item, red when inactive', () => {
    const { unmount } = renderNav([{ key: 'a', title: 'Danger', danger: true }]);
    const active = screen.getByText('Danger');
    expect(active.className).toContain('text-white');
    expect(active.className).toContain('md:text-[#b42318]');
    unmount();
    render(<SettingsSectionNav label="nav" sections={[{ key: 'a', title: 'Danger', danger: true }]} activeKey="other" onSelect={() => {}} />);
    const inactive = screen.getByText('Danger');
    expect(inactive.className).toContain('text-[#b42318]');
    expect(inactive.className).not.toContain('text-white');
  });
});
