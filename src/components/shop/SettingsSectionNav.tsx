import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

export interface SectionNavItem<K extends string = string> {
  key: K;
  title: string;
  status?: string;
  danger?: boolean;
  /** Shows a red "!" badge after the title: the owner has something to do here. */
  needsAction?: boolean;
  /** Human-readable group label; a heading is rendered whenever it changes between consecutive items. */
  group?: string;
}

interface Props<K extends string> {
  label: string;
  sections: SectionNavItem<K>[];
  activeKey: K;
  onSelect: (key: K) => void;
}

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2';

/** Section picker for the settings page: a vertical list from `md`, a scrolling chip row below. */
export function SettingsSectionNav<K extends string>({ label, sections, activeKey, onSelect }: Props<K>) {
  const { t } = useTranslation();
  return (
    <nav aria-label={label} className="mb-4 md:mb-0 md:w-[232px] md:flex-shrink-0">
      <ul className="-mx-1 flex gap-2 overflow-x-auto relative px-1 pb-1 md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:rounded-2xl md:border md:border-line md:bg-white md:p-2 md:shadow-sm">
        {sections.map((s, i) => {
          const active = s.key === activeKey;
          const groupStart = s.group !== undefined && s.group !== sections[i - 1]?.group;
          return (
            <Fragment key={s.key}>
              {groupStart && i > 0 && (
                <li role="presentation" data-testid="section-nav-divider" aria-hidden="true" className="w-px flex-shrink-0 self-stretch bg-[#e3d9ce] md:my-1 md:h-px md:w-auto md:flex-shrink md:self-auto" />
              )}
              {groupStart && (
                <li role="presentation" className="hidden md:block">
                  <div role="heading" aria-level={3} className={`px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted ${i > 0 ? 'pt-3' : 'pt-1'}`}>
                    {s.group}
                  </div>
                </li>
              )}
              <li className="flex-shrink-0 md:flex-shrink">
                <button
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelect(s.key)}
                  className={`flex min-h-11 w-full flex-col justify-center rounded-full border px-4 text-left whitespace-nowrap transition-colors md:min-h-[38px] md:rounded-xl md:px-3 md:py-1 md:whitespace-normal ${FOCUS} ${
                    active
                      ? 'border-ink bg-ink text-white focus-visible:outline-white md:border-transparent md:bg-sand md:text-ink md:focus-visible:outline-ink'
                      : 'border-[#e3d9ce] bg-white text-ink focus-visible:outline-ink hover:bg-sand md:border-transparent md:bg-transparent md:hover:bg-cream'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span className={`text-sm ${active ? 'font-bold' : 'font-medium'} ${s.danger ? (active ? 'text-white md:text-[#b42318]' :'text-[#b42318]') : ''}`}>
                      {s.title}
                    </span>
                    {s.needsAction && (
                      <span
                        role="img"
                        aria-label={t('legal.needsAction')}
                        className="inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-[#b42318] text-[11px] leading-none font-bold text-white"
                      >
                        <span aria-hidden="true">!</span>
                      </span>
                    )}
                  </span>
                  {s.status && <span className="sr-only">{s.status}</span>}
                </button>
              </li>
            </Fragment>
          );
        })}
      </ul>
    </nav>
  );
}
