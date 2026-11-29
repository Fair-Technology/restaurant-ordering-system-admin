import type { TFunction } from 'i18next';
import { translateServerError } from '../api/serverErrorMessage';

export function staffServerErrorText(err: unknown, t: TFunction): string {
  return translateServerError(err, t, '', (k) => (k === 'username' ? t('staff.username') : undefined));
}
