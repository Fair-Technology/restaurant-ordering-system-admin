import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { useModalA11y } from '../../hooks/useModalA11y';
import { useSetBusyModeMutation } from '../../services/ordersApi';
import { apiErrorMessage } from '../../features/api/errorMessage';
import { MyButton } from '../ui/MyButton';
import { MyInput } from '../ui/MyInput';

const MIN_MINUTES = 5;
const MAX_MINUTES = 120;
const MAX_PROMISE_MINUTES = 240;

interface Props {
  shopId: string;
  /** True when opened to change the delay while busy mode is already on. */
  wasActive: boolean;
  defaultMinutes: number;
  prepMinutes: { collection: number; delivery: number; dine_in: number };
  offersDelivery: boolean;
  offersDineIn: boolean;
  onClose: () => void;
  onConfirmed: () => void;
}

function parseMinutes(input: string): number | null {
  if (input.trim() === '') return null;
  const n = Number(input);
  return Number.isInteger(n) && n >= MIN_MINUTES && n <= MAX_MINUTES ? n : null;
}

/** Asks for this busy period's kitchen delay before switching busy mode on. */
export function BusyModeDialog({ shopId, wasActive, defaultMinutes, prepMinutes, offersDelivery, offersDineIn, onClose, onConfirmed }: Props) {
  const { t } = useTranslation();
  const [setBusyMode] = useSetBusyModeMutation();
  const containerRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useModalA11y({ onClose, containerRef });
  const [minutesInput, setMinutesInput] = useState(() => String(defaultMinutes));
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);

  const typed = parseMinutes(minutesInput);
  const promised = (base: number) => Math.min(MAX_PROMISE_MINUTES, base + (typed ?? 0));
  const modes = [
    t('orders.busyDialog.modeCollection', { minutes: promised(prepMinutes.collection) }),
    ...(offersDelivery ? [t('orders.busyDialog.modeDelivery', { minutes: promised(prepMinutes.delivery) })] : []),
    ...(offersDineIn ? [t('orders.busyDialog.modeDineIn', { minutes: promised(prepMinutes.dine_in) })] : []),
  ];

  const handleConfirm = async () => {
    const n = parseMinutes(minutesInput);
    if (n === null) {
      setFieldError(t('orders.busyDialog.rangeError'));
      return;
    }
    setFieldError(null);
    setSubmitting(true);
    try {
      if (wasActive) {
        await setBusyMode({ shopId, on: false }).unwrap();
      }
      await setBusyMode({ shopId, on: true, minutes: n }).unwrap();
      onConfirmed();
    } catch (err) {
      setFieldError(apiErrorMessage(err, t('orders.busyDialog.rangeError')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="busy-mode-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        ref={containerRef}
        className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 id="busy-mode-title" className="text-base font-semibold text-gray-900">{t('orders.busyDialog.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-4 space-y-3">
          <MyInput
            type="number"
            inputMode="numeric"
            min={MIN_MINUTES}
            max={MAX_MINUTES}
            step={1}
            label={t('orders.busyDialog.fieldLabel')}
            aria-label={t('orders.busyDialog.fieldLabel')}
            aria-invalid={fieldError ? true : undefined}
            value={minutesInput}
            onChange={(e) => {
              setMinutesInput(e.target.value);
              setFieldError(null);
            }}
            disabled={isSubmitting}
            hint={fieldError ? <span role="alert" className="text-[#b42318]">{fieldError}</span> : undefined}
          />
          {typed !== null && (
            <p className="text-sm text-gray-600">{t('orders.busyDialog.preview', { line: modes.join(', ') })}</p>
          )}
        </div>
        <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2">
          <MyButton variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </MyButton>
          <MyButton size="sm" onClick={() => void handleConfirm()} isPending={isSubmitting}>
            {t('orders.busyDialog.confirm')}
          </MyButton>
        </div>
      </div>
    </div>
  );
}
