// Yardım masası hata mesajları (portaldaki HelpDeskView 'H' ve 'et' ile aynı).
import { t } from './i18n';
const CODES = ['not_found', 'assigned', 'daily_limit', 'category_invalid', 'type_invalid', 'building_invalid', 'room_invalid', 'department_invalid', 'subject_invalid', 'message_invalid', 'no_record', 'busy'];
export function hdError(e: any): string {
  if (typeof e?.detail === 'string' && CODES.includes(e.detail)) return t(`hd.code.${e.detail}`);
  return e?.status === 403 ? t('common.forbidden') : e?.status === 404 ? t('hd.code.not_found') : e?.status === 503 ? t('health.err.unavailable') : e?.status === 422 ? t('hd.err.invalid') : t('dm.err.generic');
}
