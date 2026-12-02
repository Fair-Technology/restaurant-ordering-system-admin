import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const load = (lng: string) =>
  JSON.parse(fs.readFileSync(path.resolve(dirname, `../../../public/locales/${lng}/common.json`), 'utf-8'));

// Every `action` string rs-backend can write to an audit entry (grepped from rs-backend/src
// for every literal `action: '...'` / `auditAction: '...'` assignment, including the ternary
// in application/shop/updateShop/executeUpdateShop.ts). Keep this list in sync whenever
// rs-backend adds, renames or removes an audit action — that's the whole point of this test.
const ALL_BACKEND_AUDIT_ACTIONS = [
  'category.comboOrder.update',
  'category.create',
  'category.delete',
  'category.dishOrder.update',
  'category.update',
  'combo.create',
  'combo.update',
  'config.auditLogRetentionDays.update',
  'config.emailEnabled.update',
  'config.maxShopsDefault.update',
  'config.scheduleHorizonDays.update',
  'config.supportEmail.update',
  'content_report.decided',
  'customer.erase',
  'optionGroup.create',
  'optionGroup.delete',
  'optionGroup.option.disable',
  'optionGroup.option.enable',
  'optionGroup.update',
  'order.accept',
  'order.cancel',
  'order.decline',
  'order.refund',
  'platform.cover_image.delete',
  'platform.cover_image.register',
  'platform.cover_image.rename',
  'platform.cover_image.set_default',
  'platform_legal_identity.update',
  'platform_terms.draft_save',
  'platform_terms.publish',
  'product.availability',
  'product.create',
  'product.delete',
  'product.update',
  'promotion.code_create',
  'promotion.code_delete',
  'promotion.code_update',
  'promotion.loyalty_update',
  'reference_lists.update',
  'role_permissions.update',
  'shop.addressChange.approved',
  'shop.addressChange.rejected',
  'shop.addressChange.requested',
  'shop.address_override_by_superadmin',
  'shop.busy_mode',
  'shop.closures_update',
  'shop.cover_image',
  'shop.cover_image_remove',
  'shop.data_export',
  'shop.delete',
  'shop.dpa_accept',
  'shop.invoice_archive',
  'shop.legal_takedown',
  'shop.legal_update',
  'shop.logo',
  'shop.logo_remove',
  'shop.missed_orders_pause_limit',
  'shop.nameChange.approved',
  'shop.nameChange.rejected',
  'shop.nameChange.requested',
  'shop.offline_by_superadmin',
  'shop.online_toggle',
  'shop.order_settings_update',
  'shop.orders_auto_paused',
  'shop.orders_pause_toggle',
  'shop.platform_terms_accept',
  'shop.privacy_notice_accept',
  'shop.restore',
  'shop.update',
  'shop.windDown',
  'staff.create',
  'staff.delete',
  'staff.password_reset',
  'staff.update',
  'subscription.cancelResumed',
  'subscription.cancelScheduled',
  'subscription.change_cancelled',
  'subscription.change_scheduled',
  'subscription.limit_override',
  'subscription.limit_override_clear',
  'subscription.override',
  'subscription.override_expired',
  'subscription.override_removed',
  'subscription.payment_retried',
  'subscription.upgrade',
  'user.limits.update',
];

describe('backend audit action label coverage', () => {
  const en = load('en').activity.action as Record<string, unknown>;
  const de = load('de').activity.action as Record<string, unknown>;

  it.each(ALL_BACKEND_AUDIT_ACTIONS)('%s has non-empty en and de labels', (action) => {
    expect(typeof en[action] === 'string' && (en[action] as string).length > 0, `en label for ${action}`).toBe(true);
    expect(typeof de[action] === 'string' && (de[action] as string).length > 0, `de label for ${action}`).toBe(true);
  });

  it('en and de action maps have identical keys', () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
  });
});
