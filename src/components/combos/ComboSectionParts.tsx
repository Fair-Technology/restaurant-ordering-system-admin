import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ComboForm } from '../../features/combos/combos';

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-[22px] font-bold leading-7">{children}</h2>;
}

function RadioCard({ checked, onSelect, label, help }: { checked: boolean; onSelect: () => void; label: string; help: string }) {
  return (
    <label
      className={`flex min-h-[72px] cursor-pointer items-start gap-3.5 rounded-[18px] border-[1.5px] px-[18px] py-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#2563eb] ${
        checked ? 'border-ink bg-cream' : 'border-[#e6d9c6] bg-white hover:bg-cream/60'
      }`}
    >
      <input type="radio" name="combo-tax" className="mt-1 h-5 w-5 flex-none accent-[#1f1a17]" checked={checked} onChange={onSelect} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[15px] font-semibold leading-5">{label}</span>
        <span className="text-[13px] leading-[19px] text-muted">{help}</span>
      </span>
    </label>
  );
}

/** The Tax section, shared by the New combo panel and the combo editor. */
export function ComboTaxSection({ form, isGermany, set }: { form: ComboForm; isGermany: boolean; set: (patch: Partial<ComboForm>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <SectionTitle>{t('combos.sections.tax')}</SectionTitle>
      {isGermany ? (
        <div role="radiogroup" aria-label={t('combos.sections.tax')} className="flex flex-col gap-3">
          <RadioCard checked={!form.bmfDrinkShare} onSelect={() => set({ bmfDrinkShare: false })} label={t('combos.taxSplit')} help={t('combos.taxSplitHelp')} />
          <RadioCard checked={form.bmfDrinkShare} onSelect={() => set({ bmfDrinkShare: true })} label={t('combos.bmf')} help={t('combos.bmfHelp')} />
        </div>
      ) : (
        <div className="rounded-[18px] border-[1.5px] border-[#e6d9c6] bg-white px-[18px] py-4">
          <p className="text-[15px] font-semibold leading-5">{t('combos.taxSplit')}</p>
          <p className="mt-0.5 text-[13px] leading-[19px] text-muted">{t('combos.taxSplitHelp')}</p>
        </div>
      )}
    </>
  );
}
