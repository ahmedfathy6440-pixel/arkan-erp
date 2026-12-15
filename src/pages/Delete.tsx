import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useCan } from '../App';
import { useI18n, type Params } from '../i18n';
import { run } from '../api/store';
import type { Perm } from '../api/permissions';
import type { DB } from '../api/types';
import { Button, Confirm, cx, toast } from '../ui/kit';

/**
 * The one Delete button used everywhere. It is always shown to people allowed to delete, even when the record
 * cannot go yet: the dialog then says what to delete first, instead of the button silently missing.
 */
export function DeleteButton({ name, params, body, perm, onDelete, after, big, self }: { name: string; params?: Params; body: string; perm: Perm; onDelete: (d: DB) => void; after?: () => void; big?: boolean; self?: boolean }) {
  const { t } = useI18n(); const can = useCan(); const [open, setOpen] = useState(false);
  if (!self && !can(perm)) return null;
  return (
    <>
      <Button small={!big} variant={big ? 'danger' : 'ghost'} icon={Trash2} className={cx(!big && 'text-bad hover:bg-bad-soft hover:text-bad')} onClick={() => setOpen(true)}>{t('Delete')}</Button>
      {open && <Confirm title={t('Delete {name}?', { name })} body={<span className="block text-start">{t(body, params)} {t('This cannot be undone.')}</span>} submit={t('Delete')} onClose={() => setOpen(false)}
        onConfirm={() => { run(self ? 'self' : perm, onDelete); toast(t('Deleted')); after?.(); }} />}
    </>
  );
}
