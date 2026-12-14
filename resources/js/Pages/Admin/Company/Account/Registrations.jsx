import React, { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Mail, MessageCircle, Phone, Send } from 'lucide-react';
import ProviderEmailDialog from '@/Components/shared/ProviderEmailDialog';
import AppLayout from '@/Pages/Admin/Company/Safety/Layout';
import { whatsappLink } from '@/Helpers/whatsapp';
import { phoneMatches } from '@/Helpers/phone';

const date = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const action = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition';

export default function Registrations({ registrations = [], emailDefaults }) {
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(null);

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return registrations.filter(row => !needle
      || [row.company_name, row.company_code, row.email, row.contact].some(value => (value ?? '').toLowerCase().includes(needle))
      || phoneMatches(row.contact, needle));
  }, [registrations, search]);

  return <AppLayout title="Training Registrations">
    <Head title="Training Registrations"/>
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Training Registrations</h2>
          <p className="text-sm text-gray-500">New registrations waiting for an activation code. Once activated, they move to <Link href="/training-provider/trainees" className="font-semibold text-gray-900 underline">List Participant</Link>.</p>
        </div>
        <Link href="/training-provider/packages" className="rounded-xl bg-brand-400 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-brand-300">My activation codes</Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3 ring-1 ring-gray-200">
        <input type="search" value={search} onChange={event => setSearch(event.target.value)} aria-label="Search registrations" placeholder="Search name, code, email or phone" className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm sm:w-80"/>
        <p className="px-2 text-sm text-gray-500">{shown.length} waiting</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-gray-50 text-xs font-bold uppercase tracking-wider text-gray-500"><tr><th className="px-5 py-3">Company</th><th className="px-5 py-3">Contact</th><th className="px-5 py-3">Registered</th><th className="px-5 py-3 text-right">Contact them</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {shown.map(row => <tr key={row.id} className="hover:bg-gray-50">
              <td className="px-5 py-4"><span className="font-semibold text-gray-900">{row.company_name ?? '—'}</span><span className="block text-xs text-gray-500">{row.company_code}</span></td>
              <td className="whitespace-nowrap px-5 py-4 text-gray-700">
                {row.contact && <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-gray-400"/>{row.contact}</span>}
                {row.email && <span className="flex items-center gap-1.5 text-xs text-gray-500"><Mail className="h-3.5 w-3.5 text-gray-400"/>{row.email}</span>}
              </td>
              <td className="whitespace-nowrap px-5 py-4 text-gray-600">{date(row.registered_at)}{row.guide && <span className="block text-xs font-semibold text-emerald-700">Guide sent {date(row.guide.sent_at)}</span>}</td>
              <td className="px-5 py-4"><div className="flex justify-end gap-2 whitespace-nowrap">
                <button type="button" onClick={() => setSending(row)} className={`${action} bg-brand-400 text-ink-950 hover:bg-brand-300`}><Send className="h-3.5 w-3.5"/>{row.guide ? 'Resend guide' : 'Send payment guide'}</button>
                {row.contact && <a href={whatsappLink(row.contact, `Hi ${row.company_name}, thank you for registering for training with us on Safety Buddy.`)} target="_blank" rel="noreferrer" className={`${action} bg-emerald-600 text-white hover:bg-emerald-700`}><MessageCircle className="h-3.5 w-3.5"/>WhatsApp</a>}
                </div></td>
            </tr>)}
            {!shown.length && <tr><td colSpan="4" className="px-5 py-12 text-center text-gray-500">{search ? 'No company matches your search.' : 'No new registration is waiting for a code.'}</td></tr>}
          </tbody>
        </table></div>
      </section>
      {sending && <ProviderEmailDialog type="guide" company={sending} defaults={emailDefaults} last={sending.guide} onClose={() => setSending(null)}/>}
    </div>
  </AppLayout>;
}
