import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { IntakeOrder } from '../../services/ordersApi';
import { itemSummary, type LiveGroupKey } from '../../features/orders/orderView';
import { AgeRestrictedBadge, ModeBadge } from './OrderBadges';

export interface BoardColumnView {
  key: LiveGroupKey;
  title: string;
  empty: ReactNode;
  orders: IntakeOrder[];
}

interface Props {
  columns: BoardColumnView[];
  selectedId?: string;
  onSelect: (order: IntakeOrder) => void;
  timeOf: (order: IntakeOrder) => { text: string; urgent: boolean; stale: boolean };
  moneyOf: (order: IntakeOrder) => string;
  actionFor: (order: IntakeOrder) => ReactNode;
  /** Pending-status text while the order's advance action is in its undo window. */
  pendingOf: (order: IntakeOrder) => string | undefined;
}

const DOT: Record<LiveGroupKey, string> = { new: 'bg-[#c2410c]', work: 'bg-ink', ready: 'bg-[#2f8a4c]' };

/** The live queue as side-by-side columns. Presentational; every stage change is a button on the card. */
export function OrderBoard({ columns, selectedId, onSelect, timeOf, moneyOf, actionFor, pendingOf }: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-0 flex-1 gap-4">
      {columns.map((column) => (
        <section key={column.key} className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex items-center gap-2.5 border-b border-line-soft px-4 py-3">
            <span className={`h-[9px] w-[9px] rounded-full ${DOT[column.key]}`} aria-hidden="true" />
            <h2 className="text-[15px] font-bold">{column.title}</h2>
            <span className="text-[13px] text-[#8a7f77]">{column.orders.length}</span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {column.orders.length === 0 ? (
              column.empty ? <p className="p-4 text-sm text-[#8a7f77]">{column.empty}</p> : null
            ) : (
              column.orders.map((order) => {
                const selected = selectedId === order.id;
                const time = timeOf(order);
                const pendingLabel = pendingOf(order);
                return (
                  <div
                    key={order.id}
                    aria-current={selected ? 'true' : undefined}
                    onClick={() => onSelect(order)}
                    className={`cursor-pointer border-b border-line-soft p-3 transition-colors last:border-b-0 hover:bg-cream focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${
                      selected ? 'bg-cream shadow-[inset_3px_0_0_#1f1a17]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex-shrink-0 whitespace-nowrap text-[15px] font-bold tracking-[0.02em]">#{order.orderRef}</span>
                      <ModeBadge order={order} />
                      <AgeRestrictedBadge order={order} />
                      <span className={`ml-auto inline-flex items-center gap-1.5 text-[13px] font-semibold ${time.urgent ? 'text-[#b42318]' : 'text-[#4a413b]'}`}>
                        {time.text}
                        {time.stale && <span className="rounded-full bg-[#fdeceb] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#b42318]">{t('orders.live.stale')}</span>}
                      </span>
                    </div>
                    <div className="mt-1 flex min-w-0 flex-col gap-[3px]">
                      <span className="truncate text-[14px] font-bold">{order.customerName}</span>
                      <span className="truncate text-[13px] text-muted">
                        {pendingLabel ? <span aria-hidden="true">{pendingLabel}</span> : itemSummary(order.items)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        aria-label={t('orders.live.openOrder', { ref: order.orderRef })}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(order);
                        }}
                        className="cursor-pointer appearance-none rounded border-0 bg-transparent p-0 text-[15px] font-bold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                      >
                        {moneyOf(order)}
                      </button>
                      <div className="flex justify-end gap-1.5">{actionFor(order)}</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
