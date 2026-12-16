import React, { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Pages/Admin/Company/Safety/Layout';
import ProviderEmailDialog from '@/Components/shared/ProviderEmailDialog';

const date = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const STATES = {
  active: { label: 'Active', tone: 'bg-emerald-50 text-emerald-700' },
  pending: { label: 'Awaiting payment', tone: 'bg-amber-50 text-amber-800' },
  expired: { label: 'Expired', tone: 'bg-orange-50 text-orange-700' },
  no_package: { label: 'No package', tone: 'bg-gray-100 text-gray-600' },
};

/** Registration to expiry in one cell: how much of the package year has passed and how many days remain. */
function Period({ trainee }) {
  const { registered_at: registered, start_date: start, end_date: end, days_left: left } = trainee;
  if (!end) return <span className="text-gray-500">{date(registered)}</span>;
  const total = (new Date(end) - new Date(start ?? registered)) / 86400000;
  const used = total > 0 ? Math.min(100, Math.max(0, (1 - left / total) * 100)) : 100;
  const days = count => `${count} ${count === 1 ? 'day' : 'days'}`;
  // red in the last two weeks and after expiry, amber in the last two months
  const [bar, text] = left <= 14 ? ['bg-red-500', 'text-red-700'] : left <= 60 ? ['bg-amber-500', 'text-amber-700'] : ['bg-emerald-500', 'text-emerald-700'];
  const remaining = left < 0 ? `Expired ${days(-left)} ago` : left === 0 ? 'Expires today' : `${days(left)} left`;

  return <div className="w-56">
    <div className="flex justify-between gap-2 whitespace-nowrap text-xs text-gray-600"><span title="Registered">{date(registered ?? start)}</span><span title="Expires">{date(end)}</span></div>
    <div className="my-1.5 h-2 overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-label="Package time used" aria-valuenow={Math.round(used)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={remaining}>
      <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(used, 3)}%` }}/>
    </div>
    <p className={`text-xs font-bold ${text}`}>{remaining}</p>
  </div>;
}

const fieldClass = 'mt-1 block rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold normal-case tracking-normal text-gray-900';

export default function Trainees({ trainees = [], emailDefaults }) {
  const [sending, setSending] = useState(null);
  const [search, setSearch] = useState('');
  const [state, setState] = useState('');

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return trainees.filter(trainee => (!state || trainee.state === state)
      && (!needle || [trainee.company_name, trainee.company_code, trainee.email].some(value => (value ?? '').toLowerCase().includes(needle))));
  }, [trainees, search, state]);
  const active = trainees.filter(trainee => trainee.active).length;
  const filtered = search || state;
  const missing = trainees.filter(trainee => trainee.needs_receipt).length;
  const clear = () => { setSearch(''); setState(''); };

  return <AppLayout title="List Participant">
    <Head title="List Participant"/>
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Participants</h2>
          <p className="text-sm text-gray-500">Participants that activated a package you bought. Open a participant to see the full details.</p>
        </div>
        
      </div>

      {missing > 0 && <p role="status" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><strong>{missing} {missing === 1 ? 'participant has' : 'participants have'} no receipt yet.</strong> You must send the receipt after a participant is activated.</p>}

      <div className="flex flex-wrap items-end gap-4 rounded-2xl bg-white p-4 ring-1 ring-gray-200">
        <label className="min-w-[220px] flex-1 text-xs font-bold uppercase tracking-wider text-gray-500">Search
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Participant name, code or email" className={`${fieldClass} w-full`}/>
        </label>
        <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Status
          <select value={state} onChange={event => setState(event.target.value)} className={`select-3d ${fieldClass} w-48 pr-9`}>
            <option value="">All statuses</option>
            {Object.entries(STATES).filter(([key]) => trainees.some(trainee => trainee.state === key)).map(([key, item]) => <option key={key} value={key}>{item.label} ({trainees.filter(trainee => trainee.state === key).length})</option>)}
          </select>
        </label>
        {filtered && <button type="button" onClick={clear} className="pb-2 text-sm font-semibold text-gray-500 underline hover:text-gray-900">Clear filters</button>}
        <p className="ml-auto pb-2 text-sm text-gray-500">{shown.length} {shown.length === 1 ? 'result' : 'results'}</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-gray-50 text-xs font-bold uppercase tracking-wider text-gray-500"><tr><th className="w-14 px-5 py-3">#</th><th className="px-5 py-3">Participant</th><th className="px-5 py-3">Registered – Expires</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Receipt</th><th className="px-5 py-3 text-right">Details</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {shown.map((trainee, index) => { const status = STATES[trainee.state] ?? STATES.no_package; return <tr key={trainee.id} className="hover:bg-gray-50">
              <td className="px-5 py-4 text-gray-400">{index + 1}</td>
              <td className="px-5 py-4"><Link href={`/training-provider/trainees/${trainee.id}`} className="font-semibold text-gray-900 hover:underline">{trainee.company_name ?? '—'}</Link><span className="block text-xs text-gray-500">{[trainee.company_code, trainee.email].filter(Boolean).join(' · ')}</span></td>
              <td className="px-5 py-4"><Period trainee={trainee}/></td>
              <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${status.tone}`}>{status.label}</span></td>
              <td className="whitespace-nowrap px-5 py-4">
                {trainee.needs_receipt && <button type="button" onClick={() => setSending(trainee)} className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700">Send receipt</button>}
                {trainee.receipt && <span className="text-xs text-gray-600"><span className="block font-semibold text-emerald-700">Sent {date(trainee.receipt.sent_at)}</span>{trainee.receipt.receipt_no}{trainee.active && <button type="button" onClick={() => setSending(trainee)} className="ml-2 font-bold text-gray-900 underline">Resend</button>}</span>}
                {!trainee.needs_receipt && !trainee.receipt && <span className="text-gray-400">—</span>}
              </td>
              <td className="px-5 py-4 text-right"><Link href={`/training-provider/trainees/${trainee.id}`} className="rounded-lg bg-ink-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-ink-800">View</Link></td>
            </tr>; })}
            {!shown.length && <tr><td colSpan="6" className="px-5 py-12 text-center text-gray-500">{filtered ? 'No participant matches these filters.' : 'No participant has used one of your activation codes yet.'}</td></tr>}
          </tbody>
        </table></div>
      </section>
      {sending && <ProviderEmailDialog type="receipt" company={sending} defaults={emailDefaults} last={sending.receipt} onClose={() => setSending(null)}/>}
    </div>
  </AppLayout>;
}
