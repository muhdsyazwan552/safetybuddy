import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useForm } from '@inertiajs/react';
import { Send, X } from 'lucide-react';

const field = 'mt-1 block w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold normal-case tracking-normal text-gray-900';
const label = 'block text-xs font-bold uppercase tracking-wider text-gray-500';
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/**
 * Send window for the payment guide ("guide") or the receipt ("receipt").
 * The email template is on screen from the start and follows what is typed.
 * The amount is typed in every time: it is never filled in from an earlier send.
 */
export default function ProviderEmailDialog({ type, company, defaults, last, onClose }) {
  const receipt = type === 'receipt';
  const title = receipt ? 'Send receipt' : 'Send payment guide';
  const form = useForm({
    amount: '',
    note: last?.note ?? (receipt ? '' : defaults.note ?? ''),
    payment_date: last?.payment_date ?? today(),
    payment_method: last?.payment_method ?? defaults.methods[0],
  });
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const url = `/training-provider/emails/${company.id}/${type}`;
  const needsBank = !receipt && !defaults.has_bank;
  const { amount, note, payment_date, payment_method } = form.data;

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const response = await axios.post(`${url}/preview`, { amount: Number(amount) >= 1 ? amount : null, note, payment_date, payment_method });
        if (current) { setPreview(response.data); setPreviewError(''); }
      } catch (error) {
        const errors = error.response?.data?.errors;
        if (current) setPreviewError(errors ? [].concat(Object.values(errors)[0])[0] : 'The preview could not be loaded. Please try again.');
      }
    }, preview ? 500 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [url, amount, note, payment_date, payment_method]);

  const send = event => {
    event.preventDefault();
    form.post(url, { preserveScroll: true, onSuccess: onClose });
  };

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label={title}>
    <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div className="min-w-0">
          <h3 className="text-lg font-black text-gray-900">{title}</h3>
          <p className="break-words text-sm text-gray-500">{company.company_name}{preview ? ` · to ${preview.to}` : ''}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-900"><X className="h-5 w-5"/></button>
      </div>

      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[320px_minmax(0,1fr)] lg:overflow-hidden">
        <form onSubmit={send} className="space-y-4 p-5 lg:overflow-y-auto">
          <label className={label}>Amount to pay (RM) <span className="text-rose-600">*</span>
            <input type="number" min="1" step="0.01" required autoFocus value={amount} onChange={event => form.setData('amount', event.target.value)} placeholder="e.g. 1500" className={`${field} !text-lg`}/>
          </label>
          {receipt && <label className={label}>Payment date
            <input type="date" required max={today()} value={payment_date} onChange={event => form.setData('payment_date', event.target.value)} className={field}/>
          </label>}
          {receipt && <label className={label}>Paid by
            <select value={payment_method} onChange={event => form.setData('payment_method', event.target.value)} className={field}>
              {defaults.methods.map(method => <option key={method}>{method}</option>)}
            </select>
          </label>}
          <label className={label}>Your note – optional
            <textarea rows={3} maxLength={1000} value={note} onChange={event => form.setData('note', event.target.value)} className={field}/>
          </label>
          {needsBank && <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            <p>Add your bank details first, so the customer knows where to pay.</p>
            <Link href="/profile#payment" className="inline-block font-bold underline">Open Payment Details</Link>
          </div>}
          {Object.values(form.errors).map(message => <p key={message} role="alert" className="text-sm text-rose-600">{message}</p>)}
          <button disabled={form.processing || needsBank || !(Number(amount) >= 1)} className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-400 px-5 py-3 text-sm font-black text-ink-950 hover:bg-brand-300 disabled:cursor-not-allowed disabled:opacity-40"><Send className="h-4 w-4"/>{form.processing ? 'Sending…' : 'Send email'}</button>
        </form>

        <div className="flex min-h-0 flex-col border-t border-gray-100 bg-gray-50 lg:border-l lg:border-t-0">
          <p className="px-4 pt-3 text-xs font-bold uppercase tracking-wider text-gray-500">Email preview</p>
          {previewError && <p role="alert" className="px-4 pt-2 text-sm text-rose-600">{previewError}</p>}
          {preview
            ? <iframe title="Email preview" srcDoc={preview.html} sandbox="" className="h-[60vh] w-full border-0"/>
            : !previewError && <p className="flex h-[60vh] items-center justify-center text-sm text-gray-500">Loading email…</p>}
        </div>
      </div>
    </div>
  </div>;
}
