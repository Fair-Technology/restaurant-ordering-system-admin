// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { SettingsSectionNav, type SectionNavItem } from './SettingsSectionNav';

afterEach(cleanup);

const renderNav = (sections: SectionNavItem[]) =>
  render(<SettingsSectionNav label="nav" sections={sections} activeKey="a" onSelect={() => {}} />);
const nav = () => screen.getByRole('navigation', { name: 'nav' });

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
