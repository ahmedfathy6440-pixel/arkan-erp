/** Reminder texts. The team can edit every message before it is sent. */
import type { Alert } from '../api/engine';
import { aed } from '../api/ops';
import { dmy } from '../api/dates';
import type { Settings } from '../api/types';

export function reminder(a: Alert, s: Settings, lang: 'en' | 'ar'): { subject: string; body: string } {
  const en = lang === 'en'; const who = en ? a.client?.contact ?? a.employee?.name ?? '' : a.client?.contactAr || a.client?.contact || a.employee?.nameAr || a.employee?.name || '';
  const company = a.client ? (en ? a.client.name : a.client.nameAr || a.client.name) : ''; const center = en ? s.centerName : s.centerNameAr; const date = dmy(a.date); const money = a.amount === null ? '' : en ? `AED ${aed(a.amount)}` : `${aed(a.amount)} درهم`; const p = a.params; const late = Math.abs(a.days); const ejari = a.contract?.type === 'ejari';
  const DOC: Record<string, string> = { Passport: 'جواز السفر', Visa: 'التأشيرة', 'Emirates ID': 'الهوية الإماراتية', 'Labour card': 'بطاقة العمل' };
  let subject = '', text = '';
  switch (a.kind) {
    case 'contract_expiring':
      subject = en ? `Renewal of contract ${p.number}` : `تجديد العقد ${p.number}`;
      text = en ? `This is a reminder that your ${ejari ? 'Ejari / tenancy contract' : 'contract'} for ${p.units} (${company}) ends on ${date}, in ${a.days} days.\n\nTo keep your ${ejari ? 'trade license address and visa quota' : 'space'} without interruption, please confirm the renewal. We can prepare the new contract today.`
        : `نذكركم بأن ${ejari ? 'عقد إيجاري' : 'العقد'} الخاص بالوحدة ${p.units} (${company}) ينتهي بتاريخ ${date}، أي بعد ${a.days} يوم.\n\nللحفاظ على ${ejari ? 'عنوان الرخصة التجارية وحصة التأشيرات' : 'مساحتكم'} دون انقطاع، يرجى تأكيد التجديد. يمكننا تجهيز العقد الجديد اليوم.`; break;
    case 'contract_expired':
      subject = en ? `Expired contract ${p.number}` : `انتهاء العقد ${p.number}`;
      text = en ? `Your ${ejari ? 'Ejari / tenancy contract' : 'contract'} for ${p.units} (${company}) expired on ${date}.\n\nPlease contact us to renew it${ejari ? ', so that your trade license is not affected' : ''}.` : `انتهى ${ejari ? 'عقد إيجاري' : 'العقد'} الخاص بالوحدة ${p.units} (${company}) بتاريخ ${date}.\n\nيرجى التواصل معنا للتجديد${ejari ? ' حتى لا تتأثر رخصتكم التجارية' : ''}.`; break;
    case 'installment_due':
      subject = en ? `Payment due on ${date}` : `دفعة مستحقة بتاريخ ${date}`; text = en ? `A payment of ${money} for ${company} (${p.number}) is due on ${date}.\n\nPlease arrange the payment by that date.` : `تستحق دفعة بقيمة ${money} على ${company} (${p.number}) بتاريخ ${date}.\n\nيرجى ترتيب الدفع قبل هذا التاريخ.`; break;
    case 'installment_overdue':
      subject = en ? `Overdue payment, ${p.number}` : `دفعة متأخرة، ${p.number}`; text = en ? `A payment of ${money} for ${company} (${p.number}) was due on ${date} and is now ${late} days late.\n\nPlease arrange the payment, or tell us if you have already paid.` : `دفعة بقيمة ${money} على ${company} (${p.number}) كانت مستحقة بتاريخ ${date} وهي متأخرة ${late} يوم.\n\nيرجى ترتيب الدفع أو إبلاغنا إذا تم السداد.`; break;
    case 'cheque_due':
      subject = en ? `Cheque ${p.number} will be deposited` : `سيتم إيداع الشيك ${p.number}`; text = en ? `Your cheque no. ${p.number} (${p.bank}) for ${money}, dated ${date}, is due for deposit.\n\nPlease make sure the balance is available.` : `شيككم رقم ${p.number} بقيمة ${money} والمؤرخ ${date} مستحق الإيداع.\n\nيرجى التأكد من توفر الرصيد.`; break;
    case 'cheque_bounced':
      subject = en ? `Returned cheque ${p.number}` : `شيك مرتجع ${p.number}`; text = en ? `Your cheque no. ${p.number} (${p.bank}) was returned by the bank. The amount owed is ${money}.\n\nPlease settle it by bank transfer or cash, or bring a replacement cheque.` : `تم إرجاع شيككم رقم ${p.number} من البنك. المبلغ المستحق هو ${money}.\n\nيرجى السداد بتحويل بنكي أو نقداً أو إحضار شيك بديل.`; break;
    case 'license':
      subject = en ? `Trade license ${p.number}` : `الرخصة التجارية ${p.number}`; text = en ? `The trade license of ${company} (no. ${p.number}) ${a.days < 0 ? 'expired' : 'expires'} on ${date}.\n\nPlease send us a copy of the renewed license. We can also help you renew it.` : `${a.days < 0 ? 'انتهت' : 'تنتهي'} الرخصة التجارية لشركة ${company} (رقم ${p.number}) بتاريخ ${date}.\n\nيرجى إرسال نسخة من الرخصة المجددة. يمكننا أيضاً مساعدتكم في التجديد.`; break;
    case 'employee_doc':
      subject = en ? `${p.doc} renewal` : `تجديد ${DOC[p.doc]}`; text = en ? `Your ${p.doc} ${a.days < 0 ? 'expired' : 'expires'} on ${date}.\n\nPlease bring your documents to the office so we can start the renewal.` : `${DOC[p.doc]}: تاريخ الانتهاء ${date}.\n\nيرجى إحضار المستندات إلى المكتب لبدء التجديد.`; break;
  }
  return { subject, body: en ? `Dear ${who},\n\n${text}\n\nThank you,\n${center}\n${s.phone}` : `السيد/ة ${who} المحترم/ة،\n\n${text}\n\nشكراً لكم،\n${center}\n${s.phone}` };
}
export const waLink = (phone: string, text: string) => `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const a = document.createElement('textarea'); a.value = text; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok;
  }
}
