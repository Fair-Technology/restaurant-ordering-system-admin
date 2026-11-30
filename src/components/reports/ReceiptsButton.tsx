import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Receipt } from 'lucide-react';
import { useLazyGetInvoiceArchiveQuery } from '../../services/ordersApi';
import { useGetSalesReportQuery } from '../../services/reportsApi';
import {
  canDownloadMonthlyReceipts,
  previousReceiptMonthIn,
  receiptMonthIn,
  receiptsArchiveErrorKind,
  type ReceiptsArchiveErrorKind,
} from '../../features/reports/receipts';
import { rangeFor, todayIn } from '../../features/reports/reportRange';
import { downloadBase64File } from '../../features/files/downloadBase64';
import { useToast } from '../../contexts/ToastContext';
import { MyButton } from '../ui/MyButton';

interface Props {
  shopId: string;
  /** The restaurant's time zone, so "this month" is its local month. */
  timeZone: string;
  callerRole: Parameters<typeof canDownloadMonthlyReceipts>[0];
}

/**
 * Dashboard header button that opens a small panel to download every invoice and
 * correction invoice issued in one month as a ZIP. Owner only (the backend refuses
 * anyone else too), so it renders nothing for staff.
 */
export function ReceiptsButton({ shopId, timeZone, callerRole }: Props) {
  const { t } = useTranslation();
  const toast = useToast();
  const [getArchive, { isFetching }] = useLazyGetInvoiceArchiveQuery();
  const [open, setOpen] = useState(false);
  // The month the user picked; null until they touch the field.
  const [picked, setPicked] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<ReceiptsArchiveErrorKind | null>(null);
  const [now] = useState(() => new Date());
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Viewport-relative placement of the panel (position: fixed), so it can never run off-screen.
  const [panelStyle, setPanelStyle] = useState<{ top: number; left: number; width: number } | null>(null);

  // Did the shop have a previous month? Asked only while the panel is open, for calendar
  // last month regardless of the Dashboard's own date range. Errors are ignored on purpose.
  const lastMonth = rangeFor('lastMonth', todayIn(timeZone, now));
  const { data: lastMonthReport } = useGetSalesReportQuery(
    { shopId, from: lastMonth.from, to: lastMonth.to },
    { skip: !open },
  );
  const hadPreviousMonth = lastMonthReport ? lastMonthReport.totals.orderCount > 0 : true;
  const month =
    picked ?? (hadPreviousMonth ? previousReceiptMonthIn(timeZone, now) : receiptMonthIn(timeZone, now));

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const margin = 12;
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(320, window.innerWidth - margin * 2);
      let left = rect.right - width; // panel's right edge under the trigger's right edge
      left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
      setPanelStyle({ top: rect.bottom + 8, left, width });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      triggerRef.current?.focus();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const onMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) close();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open]);

  if (!canDownloadMonthlyReceipts(callerRole)) return null;

  const download = async () => {
    setErrorKind(null);
    try {
      const file = await getArchive({ shopId, month }).unwrap();
      downloadBase64File(file.fileName, file.contentBase64, file.contentType);
    } catch (error) {
      const kind = receiptsArchiveErrorKind(error);
      if (kind === 'failed') toast.error(t('reports.receipts.downloadFailed'));
      setErrorKind(kind);
    }
  };

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <MyButton
        ref={triggerRef}
        variant="secondary"
        className="gap-2"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Receipt size={16} aria-hidden="true" />
        {t('reports.receipts.button')}
      </MyButton>
      {open && panelStyle && (
        <div
          role="dialog"
          aria-label={t('reports.receipts.panelTitle')}
          style={{ position: 'fixed', top: panelStyle.top, left: panelStyle.left, width: panelStyle.width }}
          className="z-20 rounded-2xl border border-line bg-white p-4 shadow-lg"
        >
          <h2 className="text-sm font-semibold text-ink">{t('reports.receipts.panelTitle')}</h2>
          <label className="mt-3 flex items-center gap-1.5 text-[13px] text-muted">
            {t('reports.receipts.month')}
            <input
              type="month"
              value={month}
              onChange={(e) => {
                setPicked(e.target.value);
                setErrorKind(null);
              }}
              className="h-9 rounded-full border border-[#e3d9ce] bg-white px-3 text-[13px] font-semibold text-ink outline-none focus-visible:border-ink"
            />
          </label>
          <p className="mt-2 text-xs text-[#8a7f77]">{t('reports.receipts.hint')}</p>
          <MyButton
            variant="secondary"
            size="sm"
            className="mt-3 gap-2"
            disabled={!month}
            isPending={isFetching}
            onClick={() => void download()}
          >
            <Download size={16} aria-hidden="true" />
            {isFetching ? t('reports.receipts.downloading') : t('reports.receipts.download')}
          </MyButton>
          {(errorKind === 'empty' || errorKind === 'forbidden') && (
            <p role="status" className="mt-2 text-sm text-[#b42318]">
              {t(`reports.receipts.${errorKind}`)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
