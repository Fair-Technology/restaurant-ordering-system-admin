// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CompactSettingsRow } from './CompactSettingsRow';

afterEach(cleanup);

describe('CompactSettingsRow', () => {
  it('renders title, description, leading, controls and footer', () => {
    render(
      <CompactSettingsRow
        title="Shop logo"
        description="Shown at the top"
        leading={<span data-testid="lead">thumb</span>}
        controls={<button>Add logo</button>}
        footer={<p>Something failed</p>}
      />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Shop logo' })).toBeTruthy();
    expect(screen.getByText('Shown at the top')).toBeTruthy();
    expect(screen.getByTestId('lead')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add logo' })).toBeTruthy();
    expect(screen.getByText('Something failed')).toBeTruthy();
  });

  it('renders with only a title', () => {
    render(<CompactSettingsRow title="Only title" />);
    expect(screen.getByText('Only title')).toBeTruthy();
  });
});
