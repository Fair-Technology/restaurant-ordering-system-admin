import { useEffect, useId, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PendingButton } from './PendingButton';

/** Taps this soon after the undo window opens are swallowed (double-tap guard). */
export const UNDO_TAP_GUARD_MS = 600;
/** How long the green "sent" confirmation stays after the window elapses. */
export const DONE_FLASH_MS = 550;

interface OrderAdvanceButtonProps {
  pending: boolean;
  working: boolean;
  nextLabel: string;
  /** Must stay the exact accessible name while pending. */
  undoLabel: string;
  /** Translated "what is happening" text; folded into the single sr-only description while pending. */
  pendingLabel?: string;
  onStart: () => void;
  onUndo: () => void;
  /** Full className of the idle button (colors included). */
  idleClassName: string;
  /** Size/shape/typography only — no colors. Shared by the pending and done states. */
  shapeClassName: string;
}

/**
 * The advance button of an order: idle → pending (5 s undo window shown as a filling button, no
 * number) → brief green "sent" flash → idle. Timing of the real request lives in useUndoableAction.
 */
export function OrderAdvanceButton({
  pending,
  working,
  nextLabel,
  undoLabel,
  pendingLabel,
  onStart,
  onUndo,
  idleClassName,
  shapeClassName,
}: OrderAdvanceButtonProps) {
  const { t } = useTranslation();
  const hintId = useId();
  const [phase, setPhase] = useState<'idle' | 'done'>('idle');
  const armed = useRef(false);
  const prevPending = useRef(pending);
  const undoneByUs = useRef(false);

  useEffect(() => {
    if (!pending) return;
    undoneByUs.current = false;
    armed.current = false;
    const timer = setTimeout(() => {
      armed.current = true;
    }, UNDO_TAP_GUARD_MS);
    return () => clearTimeout(timer);
  }, [pending]);

  useEffect(() => {
    const was = prevPending.current;
    prevPending.current = pending;
    if (!was || pending) return;
    const ours = undoneByUs.current;
    undoneByUs.current = false;
    if (ours) return;
    setPhase('done');
    const timer = setTimeout(() => setPhase('idle'), DONE_FLASH_MS);
    return () => clearTimeout(timer);
  }, [pending]);

  const stop = (e: React.MouseEvent) => e.stopPropagation();

  if (pending) {
    return (
      <>
        <button
          type="button"
          aria-describedby={hintId}
          onClick={(e) => {
            stop(e);
            if (!armed.current) return;
            undoneByUs.current = true;
            onUndo();
          }}
          className={`${shapeClassName} relative inline-flex items-center justify-center overflow-hidden border border-[#e3d9ce] bg-white text-[#b42318]`}
        >
          <span>{undoLabel}</span>
          <span aria-hidden="true" className="order-undo-fill absolute inset-0 flex items-center justify-center bg-[#8f1c13] text-white">
            {undoLabel}
          </span>
        </button>
        <span id={hintId} className="sr-only">
          {pendingLabel ? `${pendingLabel} ${t('orders.live.undoHint')}` : t('orders.live.undoHint')}
        </span>
      </>
    );
  }

  if (phase === 'done') {
    return (
      <span
        role="status"
        className={`${shapeClassName} inline-flex items-center justify-center border border-[#2f8a4c] bg-[#2f8a4c] text-white`}
      >
        <Check aria-hidden="true" className="h-4 w-4" strokeWidth={3} />
        <span className="sr-only">{t('orders.live.actionSent')}</span>
      </span>
    );
  }

  return (
    <PendingButton
      isPending={working}
      className={idleClassName}
      onClick={(e) => {
        stop(e);
        onStart();
      }}
    >
      {nextLabel}
    </PendingButton>
  );
}
