import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  useGetShopByIdQuery,
  useListStaffQuery,
  useUpdateStaffMutation,
  useResetStaffPasswordMutation,
  useDeleteStaffMutation,
} from '../services/api';
import type { StaffAccountDto } from '../services/api';
import { Copy } from 'lucide-react';
import { PageHeader, Section } from '../components/layout/Page';
import { badgeClass, pillClass } from '../components/layout/pageStyles';
import { MyButton } from '../components/ui/MyButton';
import { MyInput } from '../components/ui/MyInput';
import { MySpinner } from '../components/ui/MySpinner';
import { PendingButton } from '../components/ui/PendingButton';
import { useToast } from '../contexts/ToastContext';
import { usePageTitle } from '../features/layout/usePageTitle';
import { DeleteStaffDialog } from '../components/staff/DeleteStaffDialog';
import { AddStaffPanel } from '../components/staff/AddStaffPanel';
import { staffServerErrorText as serverErrorText } from '../features/staff/staffServerError';
import { STAFF_PASSWORD_MIN, staffLimitReached } from '../features/staff/staff';


// ── Staff row ─────────────────────────────────────────────────────────────────

function StaffRow({ acc, shopId }: { acc: StaffAccountDto; shopId: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [updateStaff, { isLoading: toggling }] = useUpdateStaffMutation();
  const [resetStaffPassword] = useResetStaffPasswordMutation();
  const [deleteStaff, { isLoading: deleting }] = useDeleteStaffMutation();
  const [error, setError] = useState<string | null>(null);

  const handleToggleActive = async () => {
    setError(null);
    try {
      await updateStaff({
        shopId,
        staffId: acc.id,
        body: { isActive: !acc.isActive },
      }).unwrap();
      toast.success(t(acc.isActive ? 'staff.deactivated' : 'staff.activated'));
    } catch (err) {
      setError(t('staff.saveFailed', { error: serverErrorText(err, t) }));
    }
  };

  const [resetOpen, setResetOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const password = newPassword;
    if (!password) return;
    setError(null);
    setResetting(true);
    try {
      await resetStaffPassword({ shopId, staffId: acc.id, body: { password } }).unwrap();
      toast.success(t('staff.passwordReset'));
      setNewPassword('');
      setResetOpen(false);
    } catch (err) {
      setError(t('staff.saveFailed', { error: serverErrorText(err, t) }));
    } finally {
      setResetting(false);
    }
  };

  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDelete = async () => {
    setError(null);
    try {
      await deleteStaff({ shopId, staffId: acc.id }).unwrap();
      toast.success(t('staff.deleted'));
    } catch (err) {
      setError(t('staff.saveFailed', { error: serverErrorText(err, t) }));
    } finally {
      setConfirmingDelete(false);
    }
  };

  const name = acc.displayName ?? acc.username;
  const initials =
    name
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || '?';

  return (
    <div className="border-b border-line-soft last:border-b-0">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <span
          aria-hidden="true"
          className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${
            acc.isActive ? 'bg-ink text-white' : 'bg-sand text-[#8a7f77]'
          }`}
        >
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-bold">{name}</span>
            <span className={badgeClass.neutral}>{acc.role === 'manager' ? t('staff.roleManager') : t('staff.roleStaff')}</span>
            {acc.isLocked && <span className={badgeClass.warn}>{t('staff.locked')}</span>}
            {!acc.isActive && <span className={badgeClass.bad}>{t('staff.inactive')}</span>}
          </div>
          <p className="mt-0.5 truncate text-xs text-[#8a7f77]">{acc.username}</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button
            type="button"
            aria-expanded={resetOpen}
            className={pillClass(false)}
            onClick={() => {
              setResetOpen((v) => !v);
              setNewPassword('');
            }}
          >
            {t('staff.resetPassword')}
          </button>
          <PendingButton type="button" className={pillClass(false)} isPending={toggling} onClick={handleToggleActive}>
            {acc.isActive ? t('staff.deactivate') : t('staff.activate')}
          </PendingButton>
          <PendingButton
            type="button"
            className="h-[34px] rounded-full border border-[#f5c2bd] bg-white px-3.5 text-[13px] font-bold whitespace-nowrap text-[#b42318] hover:bg-[#fdeceb]"
            isPending={deleting}
            onClick={() => setConfirmingDelete(true)}
          >
            {t('staff.delete')}
          </PendingButton>
        </div>
      </div>
      {resetOpen && (
        <form onSubmit={handleResetPassword} className="flex flex-wrap items-end gap-2 bg-cream px-4 py-3">
          <div className="min-w-0 flex-1 sm:max-w-xs">
            <MyInput
              type="password"
              required
              autoFocus
              autoComplete="new-password"
              label={t('staff.newPassword', { name })}
              hint={t('staff.passwordHint', { min: STAFF_PASSWORD_MIN })}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <PendingButton type="submit" isPending={resetting} disabled={!newPassword} className={pillClass(true)}>
            {t('staff.savePassword')}
          </PendingButton>
          <button type="button" className={pillClass(false)} onClick={() => setResetOpen(false)}>
            {t('common.cancel')}
          </button>
        </form>
      )}
      {confirmingDelete && (
        <DeleteStaffDialog name={name} deleting={deleting} onCancel={() => setConfirmingDelete(false)} onConfirm={handleDelete} />
      )}
      {error && <p role="alert" className="px-4 pb-3 text-xs text-[#b42318]">{error}</p>}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export function StaffPage() {
  usePageTitle('nav.staff');
  const { shopId } = useParams<{ shopId: string }>();
  const { t } = useTranslation();
  const { data: shop } = useGetShopByIdQuery({ shopId: shopId! });
  const canManage = (shop?.callerPermissions ?? []).includes('manage_staff');
  const { data, isLoading, isError } = useListStaffQuery({ shopId: shopId! }, { skip: !canManage });
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);

  if (shop && !canManage) {
    return (
      <div>
        <PageHeader eyebrow={t('nav.group.business')} title={t('staff.title')} />
        <Section padded>
          <p className="text-sm text-[#4a413b]">{t('staff.accessDenied')}</p>
        </Section>
      </div>
    );
  }

  if (isLoading) return <MySpinner label={t('staff.title')} />;
  if (isError || !data) return <p className="text-sm text-[#b42318]">{t('staff.loadError')}</p>;

  const canGrantManager = shop?.callerRole !== 'manager';
  const loginUrl = shop?.slug ? `${window.location.origin}/${shop.slug}/staff` : '';
  const limitReached = staffLimitReached(data.limit, data.activeCount);

  const copyLoginUrl = async () => {
    try {
      await navigator.clipboard.writeText(loginUrl);
      toast.success(t('staff.loginUrlCopied'));
    } catch {
      toast.error(t('staff.loginUrlCopyFailed'));
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('nav.group.business')}
        title={t('staff.title')}
        count={
          data.limit !== null && data.limit !== -1
            ? t('staff.usage', { count: data.activeCount, limit: data.limit })
            : t('staff.count', { count: data.staff.length })
        }
        description={
          loginUrl ? (
            <span className="inline-flex flex-wrap items-center gap-1">
              {t('staff.loginUrl', { url: loginUrl })}
              <button
                type="button"
                aria-label={t('staff.copyLoginUrl')}
                title={t('staff.copyLoginUrl')}
                onClick={copyLoginUrl}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-sand"
              >
                <Copy size={14} aria-hidden="true" />
              </button>
            </span>
          ) : undefined
        }
        actions={
          <MyButton
            type="button"
            disabled={limitReached}
            title={limitReached ? t('staff.limitReached', { limit: data.limit }) : undefined}
            onClick={() => setShowForm(true)}
            className="gap-1.5"
          >
            {t('staff.newLogin')}
          </MyButton>
        }
      />

      {shopId && showForm && (
        <AddStaffPanel shopId={shopId} canGrantManager={canGrantManager} rolePermissions={data.rolePermissions} onClose={() => setShowForm(false)} />
      )}

      <Section title={t('staff.listTitle')} count={data.staff.length}>
        {data.staff.length === 0 ? (
          <div className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream p-4">
            <p className="text-sm text-[#8a7f77]">{t('staff.empty')}</p>
          </div>
        ) : (
          data.staff.map((acc) => <StaffRow key={acc.id} acc={acc} shopId={shopId!} />)
        )}
        {limitReached && (
          <p className="border-t border-line-soft px-4 py-3 text-[13px] text-muted">
            {t('staff.limitReached', { limit: data.limit })}
          </p>
        )}
      </Section>
    </div>
  );
}
