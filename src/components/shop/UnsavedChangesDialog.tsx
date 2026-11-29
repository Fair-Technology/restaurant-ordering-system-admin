import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useModalA11y } from '../../hooks/useModalA11y';
import { MyButton } from '../ui/MyButton';

interface Props {
  onStay: () => void;
  onDiscard: () => void;
}

/** Shown when the user tries to leave the Settings page with changes they have not saved. */
export function UnsavedChangesDialog({ onStay, onDiscard }: Props) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useModalA11y({ onClose: onStay, containerRef });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onStay} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unsaved-changes-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        ref={containerRef}
        className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm"
      >
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 id="unsaved-changes-title" className="text-base font-semibold text-gray-900">{t('shops.unsavedChangesTitle')}</h2>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600">{t('shops.unsavedChangesText')}</p>
        </div>
        <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2">
          <MyButton variant="secondary" size="sm" onClick={onStay}>
            {t('shops.unsavedChangesStay')}
          </MyButton>
          <MyButton variant="danger" size="sm" onClick={onDiscard}>
            {t('shops.unsavedChangesDiscard')}
          </MyButton>
        </div>
      </div>
    </div>
  );
}
