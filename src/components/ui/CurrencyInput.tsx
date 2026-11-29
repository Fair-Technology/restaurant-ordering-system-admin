import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { shopLocale } from '../../utils/locale';

const BASE =
  'w-full bg-white border rounded-lg px-3 py-2 text-sm text-gray-900 ' +
  'focus:outline-none focus:ring-2 transition-all duration-150';
// Mutually exclusive: never emit grey and red variants of the same property together.
const STATE_NORMAL = 'border-gray-200 focus:border-gray-400 focus:ring-gray-900/20';
const STATE_INVALID = 'border-[#b42318] focus:border-[#b42318] focus:ring-[#b42318]/30';

interface CurrencyInputProps {
  label?: string;
  /** Accessible name for when there is no visible `label` (e.g. one input per table row). */
  ariaLabel?: string;
  valueCents: number;
  onChange: (cents: number) => void;
  className?: string;
  /** Replaces the default label look (same as MyInput's) (e.g. to match a neighbouring field's label). */
  labelClassName?: string;
  /** Shop's country code, for de-AT/de-CH etc; omitted falls back to the UI-language default (de-DE / en-GB). */
  countryCode?: string | null;
  id?: string;
  invalid?: boolean;
  'aria-describedby'?: string;
}

export function CurrencyInput({ label, ariaLabel, valueCents, onChange, className = '', labelClassName, countryCode, id: idProp, invalid, 'aria-describedby': ariaDescribedBy }: CurrencyInputProps) {
  const { i18n } = useTranslation();
  const generatedId = useId();
  const id = idProp ?? generatedId;
  // +0 and -0 are the same number, so a typed minus on an all-zero field is remembered here.
  const [negativeZero, setNegativeZero] = useState(false);
  const negative = valueCents !== 0 ? valueCents < 0 : negativeZero;
  const formatted = new Intl.NumberFormat(shopLocale(i18n.language, countryCode), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valueCents / 100);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const digit = parseInt(e.key, 10);
    if (!isNaN(digit) && e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      const magnitude = Math.min(Math.abs(valueCents) * 10 + digit, 99_999_999);
      onChange(negative ? -magnitude : magnitude);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      const magnitude = Math.floor(Math.abs(valueCents) / 10);
      if (magnitude === 0) setNegativeZero(false);
      onChange(negative && magnitude !== 0 ? -magnitude : magnitude);
    } else if (e.key === '-') {
      e.preventDefault();
      if (valueCents !== 0) onChange(-valueCents);
      else setNegativeZero(!negativeZero);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const match = /^(-?)(\d+)(?:[.,](\d{1,2}))?$/.exec(e.clipboardData.getData('text').trim());
    if (!match) return;
    const [, sign, whole, frac = ''] = match;
    const magnitude = Math.min(parseInt(whole, 10) * 100 + parseInt(frac.padEnd(2, '0'), 10), 99_999_999);
    if (magnitude === 0) setNegativeZero(sign === '-');
    onChange(sign === '-' ? -magnitude : magnitude);
  };

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className={labelClassName ?? 'text-[13px] font-semibold text-[#4a413b]'}>{label}</label>
      )}
      <input
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid ? 'true' : undefined}
        aria-describedby={ariaDescribedBy}
        type="text"
        inputMode="numeric"
        value={formatted}
        onChange={() => {}}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        className={`${BASE} ${invalid ? STATE_INVALID : STATE_NORMAL} ${className}`}
      />
    </div>
  );
}
