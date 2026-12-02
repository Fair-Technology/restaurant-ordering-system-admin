import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MyButton } from '../ui/MyButton';
import { useModalA11y } from '../../hooks/useModalA11y';

export function DeleteStaffDialog({ name, deleting, onCancel, onConfirm }: { name: string; deleting: boolean; onCancel: () => void; onConfirm: () => void }) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useModalA11y({ onClose: onCancel, containerRef, disabled: deleting });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" data-testid="delete-staff-backdrop" onClick={() => { if (!deleting) onCancel(); }} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-staff-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        ref={containerRef}
        className="relative w-full max-w-sm rounded-2xl bg-white shadow-xl"
      >
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 id="delete-staff-title" className="text-base font-semibold text-gray-900">
            {t('staff.deleteTitle', { name })}
          </h2>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600">{t('staff.deleteWarning')}</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">
          <MyButton type="button" variant="secondary" size="sm" disabled={deleting} onClick={onCancel}>
            {t('common.cancel')}
          </MyButton>
          <MyButton type="button" variant="danger" size="sm" isPending={deleting} onClick={onConfirm}>
            {t('staff.delete')}
          </MyButton>
        </div>
      </div>
    </div>
  );
}
