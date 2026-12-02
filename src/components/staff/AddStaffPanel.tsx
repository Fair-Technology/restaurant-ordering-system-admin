import { useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCreateStaffMutation } from '../../services/api';
import type { ShopPermission, StaffRole } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { serverErrorInfo } from '../../features/api/serverErrorMessage';
import { describePermissions } from '../../features/staff/permissionLabels';
import { staffServerErrorText } from '../../features/staff/staffServerError';
import { EMPTY_STAFF_FORM, STAFF_PASSWORD_MIN, isStaffFormDirty, type StaffForm } from '../../features/staff/staff';
import { Drawer } from '../ui/Drawer';
import { MyButton } from '../ui/MyButton';
import { MyInput } from '../ui/MyInput';

interface AddStaffPanelProps {
  shopId: string;
  canGrantManager: boolean;
  rolePermissions: { manager: ShopPermission[]; staff: ShopPermission[] };
  onClose: () => void;
}

export function AddStaffPanel({ shopId, canGrantManager, rolePermissions, onClose }: AddStaffPanelProps) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [createStaff, { isLoading }] = useCreateStaffMutation();
  const [form, setForm] = useState<StaffForm>(EMPTY_STAFF_FORM);
  const [error, setError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const set = (patch: Partial<StaffForm>) => {
    if ('username' in patch) setUsernameError(null);
    setForm((f) => ({ ...f, ...patch }));
  };

  const permissionList = describePermissions(rolePermissions[form.role] ?? [], i18n.language);
  const hasRefund = (rolePermissions[form.role] ?? []).includes('refund_orders');

  const close = () => {
    if (isStaffFormDirty(form) && !window.confirm(t('staff.discardConfirm'))) return;
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUsernameError(null);
    try {
      await createStaff({
        shopId,
        body: {
          username: form.username,
          password: form.password,
          role: form.role,
          displayName: form.displayName.trim() || null,
        },
      }).unwrap();
      toast.success(t('staff.created'));
      onClose();
    } catch (err) {
      const message = staffServerErrorText(err, t);
      if (serverErrorInfo(err).field === 'username') {
        setUsernameError(message);
        document.getElementById('staff-username-input')?.focus();
      } else {
        setError(t('staff.saveFailed', { error: message }));
      }
    }
  };

  return (
    <Drawer label={t('staff.newLoginTitle')} onClose={close} widthClassName="sm:w-[440px]">
      <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
        <h3 className="text-[15px] font-bold">{t('staff.newLoginTitle')}</h3>
        <button
          type="button"
          aria-label={t('common.close')}
          onClick={close}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-sand focus-visible:outline-2 focus-visible:outline-ink"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {error && (
            <p role="alert" className="rounded-xl border border-[#f5c2bd] bg-[#fdeceb] px-3.5 py-2.5 text-sm text-[#8f1c13]">
              {error}
            </p>
          )}
          <MyInput
            id="staff-username-input"
            type="text"
            required
            autoComplete="username"
            label={t('staff.username')}
            value={form.username}
            onChange={(e) => set({ username: e.target.value })}
            aria-invalid={usernameError ? 'true' : undefined}
            aria-describedby={usernameError ? 'staff-username-error' : undefined}
            className={usernameError ? 'border-[#b42318] focus:border-[#b42318] focus:ring-[#b42318]/30' : ''}
          />
          {usernameError && (
            <p id="staff-username-error" role="alert" className="text-xs text-[#b42318]">
              {usernameError}
            </p>
          )}
          <MyInput
            type="text"
            label={t('staff.displayName')}
            value={form.displayName}
            onChange={(e) => set({ displayName: e.target.value })}
          />
          <MyInput
            type="password"
            required
            minLength={STAFF_PASSWORD_MIN}
            autoComplete="new-password"
            label={t('staff.password')}
            hint={t('staff.passwordHint', { min: STAFF_PASSWORD_MIN })}
            value={form.password}
            onChange={(e) => set({ password: e.target.value })}
          />
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-[#4a413b]">{t('staff.role')}</span>
            <select
              value={form.role}
              onChange={(e) => set({ role: e.target.value as StaffRole })}
              className="h-[38px] w-full rounded-[10px] border border-[#e3d9ce] bg-white px-3 text-sm text-ink focus:border-ink focus:ring-1 focus:ring-ink focus:outline-none"
            >
              {canGrantManager && <option value="manager">{t('staff.roleManager')}</option>}
              <option value="staff">{t('staff.roleStaff')}</option>
            </select>
          </label>
          {permissionList && (
            <p className="text-xs text-[#8a7f77]">
              {t('staff.roleExplanation', {
                role: form.role === 'manager' ? t('staff.roleManager') : t('staff.roleStaff'),
                permissions: permissionList,
              })}
            </p>
          )}
          {permissionList && !hasRefund && <p className="text-xs text-[#8a7f77]">{t('staff.noRefunds')}</p>}
        </div>
        <div className="flex gap-2 border-t border-line-soft p-4">
          <MyButton type="submit" isPending={isLoading}>
            {t('staff.add')}
          </MyButton>
          <MyButton type="button" variant="secondary" disabled={isLoading} onClick={close}>
            {t('common.cancel')}
          </MyButton>
        </div>
      </form>
    </Drawer>
  );
}
