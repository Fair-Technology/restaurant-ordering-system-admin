import type { ReactNode } from 'react';
import { MyCard } from './MyCard';

interface CompactSettingsRowProps {
  title: ReactNode;
  /** One short, muted line under the title. */
  description?: ReactNode;
  /** Optional thumbnail / swatch / icon shown before the title. */
  leading?: ReactNode;
  /** Controls, right-aligned on wide screens and wrapping below the title on phones. */
  controls?: ReactNode;
  /** Optional full-width content under the row (e.g. error lines). */
  footer?: ReactNode;
  /** Extra classes for the controls wrapper (e.g. `sm:flex-nowrap` to keep controls on one line). */
  controlsClassName?: string;
  /** Extra classes for the title+description column (e.g. a minimum width). */
  titleColumnClassName?: string;
  /** Extra classes for the row container (e.g. `sm:flex-wrap` to let controls drop below). */
  rowClassName?: string;
  className?: string;
}

/**
 * One settings item in a single compact row inside a card: leading visual + title + description
 * on the left, controls on the right. No separate header band.
 */
export function CompactSettingsRow({ title, description, leading, controls, footer, controlsClassName = '', titleColumnClassName = '', rowClassName = '', className = '' }: CompactSettingsRowProps) {
  return (
    <MyCard className={className}>
      <div className={`flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 ${rowClassName}`}>
        <div className={`flex min-w-0 items-center gap-3 sm:flex-1 ${titleColumnClassName}`}>
          {leading && <div className="shrink-0">{leading}</div>}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">{title}</h2>
            {description && <p className="text-[13px] text-muted">{description}</p>}
          </div>
        </div>
        {controls && (
          <div className={`flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 sm:justify-end ${controlsClassName}`}>
            {controls}
          </div>
        )}
      </div>
      {footer && <div className="px-4 pb-3 sm:px-5">{footer}</div>}
    </MyCard>
  );
}
