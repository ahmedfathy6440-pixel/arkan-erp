import { useState } from 'react';
import { useCan } from '../App';
import { useI18n } from '../i18n';
import { run, useDb } from '../api/store';
import * as ops from '../api/ops';
import { byId, chequeState, installmentState, receivables, sum, type Receivable } from '../api/engine';
import type { Cheque, Payment, PaymentPlan, PayMethod } from '../api/types';
import { dmy, today } from '../api/dates';
import { DeleteButton } from './Delete';
import { Button, DateField, ModalForm, Money, NumberField, SelectField, TextField, toast, useAct, useForm } from '../ui/kit';

export const PLAN: Record<PaymentPlan, string> = { one: 'One payment', quarterly: 'Quarterly', monthly: 'Monthly', pdc: 'Post-dated cheques' };
export const METHOD: Record<PayMethod, string> = { bank: 'Bank transfer', cash: 'Cash', card: 'Card', cheque: 'Cheque' };
export const BANKS = ['Emirates NBD', 'Sharjah Islamic Bank', 'Abu Dhabi Commercial Bank', 'First Abu Dhabi Bank', 'Mashreq', 'Dubai Islamic Bank', 'Abu Dhabi Islamic Bank', 'RAKBANK', 'Commercial Bank of Dubai', 'Other bank'];
/** Empty number fields hold NaN. The operation then refuses with a clear message. */
export const zero = (n: number) => (Number.isFinite(n) ? n : 0);

export function PaymentForm({ clientId, contractId, target, onClose }: { clientId: string; contractId: string | null; target?: Receivable; onClose: () => void }) {
  const { t, name } = useI18n(); const db = useDb();
  const open = receivables(db, { clientId, ...(contractId ? { contractId } : {}) }).filter((r) => r.balance > 0); const first = target ?? open[0];
  const f = useForm({ target: first?.id ?? '', amount: first?.balance ?? NaN, date: today(), method: 'bank' as PayMethod, reference: '', note: '' });
  const label = (r: Receivable) => `${r.isDeposit ? t('Security deposit') : r.kind === 'invoice' ? byId(db.invoices, r.id)?.number : t('Installment {n}', { n: r.seq })} | ${dmy(r.dueDate)} | ${ops.aed(r.balance)}`;
  return (
    <ModalForm title={t('Record payment')} submit={t('Save payment')} onClose={onClose} onSubmit={() => {
      const p = run('payments', (d) => ops.recordPayment(d, { clientId, contractId, targetId: f.v.target, amount: zero(f.v.amount), date: f.v.date, method: f.v.method, reference: f.v.reference, note: f.v.note }));
      toast(t('Payment saved, receipt {number}', { number: p.receiptNo })); onClose();
    }}>
      <p className="sm:col-span-2"><bdi className="font-bold">{name(byId(db.clients, clientId))}</bdi> &middot; {t('Open balance')}: <Money n={sum(open, (r) => r.balance)} strong /></p>
      <SelectField wide label={t('Pay first')} value={f.v.target} onChange={(id) => f.set({ ...f.v, target: id, amount: open.find((r) => r.id === id)!.balance })} options={open.map((r) => [r.id, label(r)])} hint={t('Anything above this amount goes to the next oldest payments.')} />
      <NumberField label={t('Amount (AED)')} required {...f.bind('amount')} hint={t('With VAT. A part payment is fine.')} errors={['Enter an amount above zero.', 'The amount is more than the open balance of AED {balance}.']} />
      <DateField label={t('Payment date')} required {...f.bind('date')} errors={['The payment date cannot be in the future.']} />
      <SelectField label={t('Method')} value={f.v.method} onChange={(m) => f.set({ ...f.v, method: m as PayMethod })} options={(['bank', 'cash', 'card'] as const).map((m) => [m, t(METHOD[m])])} hint={t('For a cheque, use Add cheque on the contract.')} />
      <TextField label={t('Reference')} {...f.bind('reference')} dir="ltr" /><TextField wide label={t('Note')} {...f.bind('note')} />
    </ModalForm>
  );
}

export function ChequeForm({ contractId, onClose }: { contractId: string; onClose: () => void }) {
  const { t } = useI18n(); const db = useDb();
  const open = db.installments.filter((i) => i.contractId === contractId).map((i) => ({ i, st: installmentState(db, i) })).filter(({ st }) => st.balance > 0 && !st.covered).sort((a, b) => a.i.dueDate.localeCompare(b.i.dueDate));
  const dateFor = (d: string) => (d > today() ? d : today()); const first = open[0];
  const f = useForm({ id: first?.i.id ?? '', number: '', bank: BANKS[0], date: first ? dateFor(first.i.dueDate) : today(), amount: first?.st.balance ?? NaN });
  return (
    <ModalForm title={t('Add cheque')} submit={t('Save cheque')} onClose={onClose} onSubmit={() => { run('payments', (d) => ops.addCheque(d, { installmentId: f.v.id, number: f.v.number, bank: f.v.bank, date: f.v.date, amount: zero(f.v.amount) })); toast(t('Cheque saved')); onClose(); }}>
      <SelectField wide label={t('This cheque pays')} value={f.v.id} onChange={(id) => { const x = open.find((q) => q.i.id === id)!; f.set({ ...f.v, id, amount: x.st.balance, date: dateFor(x.i.dueDate) }); }}
        options={open.map(({ i, st }) => [i.id, `${i.kind === 'deposit' ? t('Security deposit') : t('Installment {n}', { n: i.seq })} | ${dmy(i.dueDate)} | ${ops.aed(st.balance)}`])} />
      <TextField label={t('Cheque number')} required {...f.bind('number')} dir="ltr" inputMode="numeric" errors={['Enter the cheque number.', 'This cheque number is already recorded for {bank}.']} />
      <SelectField label={t('Bank')} {...f.bind('bank')} options={BANKS.map((b) => [b, t(b)])} />
      <DateField label={t('Cheque date')} required {...f.bind('date')} errors={['Enter a valid date.']} />
      <NumberField label={t('Amount (AED)')} required {...f.bind('amount')} errors={['Enter an amount above zero.', 'This installment has AED {balance} left to cover by cheque.']} />
    </ModalForm>
  );
}

/** Moves a cheque through Pending, Deposited, Cleared and Bounced. Only the steps that make sense now are offered. */
export function ChequeActions({ q }: { q: Cheque }) {
  const { t } = useI18n(); const db = useDb(); const can = useCan(); const act = useAct(); const [dlg, setDlg] = useState<'bounce' | null>(null); const f = useForm({ date: today(), note: '' });
  if (!can('payments')) return null;
  const s = chequeState(db, q); const due = q.date <= today();
  return (
    <span className="inline-flex flex-wrap justify-end gap-1">
      {s === 'pending' && due && <Button small onClick={() => act(() => run('payments', (d) => ops.depositCheque(d, q.id, today())), 'Cheque deposited')}>{t('Deposit')}</Button>}
      {s === 'deposited' && <Button small onClick={() => act(() => run('payments', (d) => ops.clearCheque(d, q.id, today())), 'Cheque cleared')}>{t('Mark cleared')}</Button>}
      {(s === 'pending' || s === 'returned' || s === 'bounced') && <DeleteButton name={q.number} body="The cheque is removed. If it was pending, the payment it covered is no longer covered." perm="payments" onDelete={(d) => ops.deleteCheque(d, q.id)} />}
      {((s === 'pending' && due) || s === 'deposited' || s === 'cleared') && <Button small variant="danger" onClick={() => setDlg('bounce')}>{t('Mark bounced')}</Button>}
      {dlg === 'bounce' && (
        <ModalForm danger title={t('Mark cheque {number} as bounced', { number: q.number })} submit={t('Mark bounced')} onClose={() => setDlg(null)} onSubmit={() => { run('payments', (d) => ops.bounceCheque(d, q.id, f.v.date, f.v.note)); toast(t('Cheque bounced. The amount is owed again and an alert was raised.')); setDlg(null); }}>
          <p className="text-start text-ink-2 sm:col-span-2">{t('AED {amount} goes back to the client balance.', { amount: ops.aed(q.amount) })}</p>
          <DateField label={t('Date')} {...f.bind('date')} errors={['The date cannot be in the future.']} /><TextField label={t('Reason from the bank')} {...f.bind('note')} />
        </ModalForm>
      )}
    </span>
  );
}

/** Deleting a payment puts the amount back on the client balance. */
export const DeletePayment = ({ p }: { p: Payment }) => <DeleteButton name={p.receiptNo} body="The payment is removed from the accounts and the amount is owed again." perm="payments" onDelete={(d) => ops.deletePayment(d, p.id)} />;
