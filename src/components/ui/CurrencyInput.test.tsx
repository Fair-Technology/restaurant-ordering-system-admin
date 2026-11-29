// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CurrencyInput } from './CurrencyInput';

const lang = vi.hoisted(() => ({ current: 'en' }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: lang.current } }) }));

afterEach(() => {
  cleanup();
  lang.current = 'en';
});

function setup(start = 0) {
  const onChange = vi.fn();
  function Harness() {
    const [v, setV] = useState(start);
    return <CurrencyInput ariaLabel="price" valueCents={v} onChange={(c) => { onChange(c); setV(c); }} />;
  }
  render(<Harness />);
  const input = screen.getByLabelText('price') as HTMLInputElement;
  const press = (...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(input, { key }));
  const paste = (text: string) =>
    fireEvent.paste(input, { clipboardData: { getData: () => text } });
  return { onChange, press, paste, input, last: () => onChange.mock.calls.at(-1)?.[0] };
}

describe('CurrencyInput', () => {
  it('digits build a positive value', () => {
    const { press, last } = setup();
    press('1', '2', '3');
    expect(last()).toBe(123);
  });

  it('Backspace removes the trailing digit', () => {
    const { press, last } = setup(123);
    press('Backspace');
    expect(last()).toBe(12);
  });

  it('a leading minus is kept: -, 1, 0, 0 gives -100', () => {
    const { press, last, input } = setup();
    press('-', '1', '0', '0');
    expect(last()).toBe(-100);
    expect(input.value).toContain('-');
  });

  it('pressing minus twice flips the sign back to positive', () => {
    const { press, last } = setup();
    press('-', '5', '-');
    expect(last()).toBe(5);
    press('-', '0');
    expect(last()).toBe(-50);
    press('-');
    expect(last()).toBe(50);
  });

  it('backspacing a negative value to 0 does not leave the sign stuck', () => {
    const { press, last } = setup();
    press('-', '7', 'Backspace', '4');
    expect(last()).toBe(4);
  });

  describe('paste', () => {
    it("parses '9,50' (comma decimal) as 950", () => {
      const { paste, last } = setup();
      paste('9,50');
      expect(last()).toBe(950);
    });

    it.each(['de', 'en'])("parses '9.50' (dot decimal) as 950 with UI language %s", (language) => {
      lang.current = language;
      const { paste, last } = setup();
      paste('9.50');
      expect(last()).toBe(950);
    });

    it.each(['de', 'en'])("parses '9,50' as 950 with UI language %s", (language) => {
      lang.current = language;
      const { paste, last } = setup();
      paste('9,50');
      expect(last()).toBe(950);
    });

    it('parses whole numbers, single decimals and surrounding whitespace', () => {
      const { paste, last } = setup();
      paste('9');
      expect(last()).toBe(900);
      paste(' 12.5 ');
      expect(last()).toBe(1250);
      paste('0,00');
      expect(last()).toBe(0);
    });

    it('pasting a negative price keeps the minus sign', () => {
      const { paste, last, input } = setup();
      paste('-4,20');
      expect(last()).toBe(-420);
      expect(input.value).toContain('-');
    });

    it('pasting -0 on a zero field preserves the sign for following digits', () => {
      const { paste, press, last } = setup();
      paste('-0,00');
      press('5');
      expect(last()).toBe(-5);
    });

    it.each(['abc', '9.5.0', '9,500', '--5', '', '$9.50'])('rejects %j and leaves the value unchanged', (text) => {
      const { paste, onChange, input } = setup(100);
      paste(text);
      expect(onChange).not.toHaveBeenCalled();
      expect(input.value).toBe('1.00');
    });

    it('caps the magnitude like typing does', () => {
      const { paste, last } = setup();
      paste('9999999999');
      expect(last()).toBe(99_999_999);
    });

    it('overwrites an existing value instead of appending', () => {
      const { paste, last } = setup(100);
      paste('9,50');
      expect(last()).toBe(950);
    });
  });

  it('invalid and normal state classes are mutually exclusive', () => {
    const grey = ['border-gray-200', 'focus:border-gray-400', 'focus:ring-gray-900/20'];
    const red = ['border-[#b42318]', 'focus:border-[#b42318]', 'focus:ring-[#b42318]/30'];
    const { rerender } = render(<CurrencyInput ariaLabel="p" valueCents={0} onChange={() => {}} invalid />);
    let cls = screen.getByLabelText('p').className.split(' ');
    red.forEach((c) => expect(cls).toContain(c));
    grey.forEach((c) => expect(cls).not.toContain(c));
    rerender(<CurrencyInput ariaLabel="p" valueCents={0} onChange={() => {}} />);
    cls = screen.getByLabelText('p').className.split(' ');
    grey.forEach((c) => expect(cls).toContain(c));
    red.forEach((c) => expect(cls).not.toContain(c));
  });

  it('default label style matches MyInput', () => {
    render(<CurrencyInput label="Price" valueCents={0} onChange={() => {}} />);
    expect(screen.getByText('Price').className).toBe('text-[13px] font-semibold text-[#4a413b]');
  });
});
