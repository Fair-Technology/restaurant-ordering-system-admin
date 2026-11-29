import { useTranslation } from 'react-i18next';

/** Polite "Not saved yet" hint shown next to a card's own Save button while its draft differs from the server value. */
export function UnsavedBadge({ show }: { show: boolean }) {
  const { t } = useTranslation();
  if (!show) return null;
  return (
    <span role="status" aria-live="polite" className="text-[13px] font-medium text-[#8a5a00]">
      {t('shops.notSavedYet')}
    </span>
  );
}
