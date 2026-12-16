// resources/js/Pages/Contractor/Components/BulkStaffModal.jsx
// Leader only: register a group of workers at once.
// Step 1 = the leader reads + ticks every Safety Passport topic once (after briefing the workers),
// step 2 = a list of workers, typed row by row or pasted from Excel / WhatsApp.
import React, { useEffect, useRef, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { X, Users, ShieldCheck, ArrowRight, ArrowLeft, Loader2, Plus, ClipboardPaste, Trash2, AlertCircle, Info } from 'lucide-react';
import PhoneInput from '@/Components/PhoneInput';
import { showAlert } from '@/Helpers/alert';
import { localDigits } from '@/Helpers/phone';
import { parseStaffList } from '@/Helpers/staffList';
import { PassportChecklist } from './AddStaffModal';

export const BULK_LIMIT = 50; // same as SubconPublicController::BULK_LIMIT

let seq = 0;
const blankRow = (r = {}) => ({ _key: ++seq, name: '', contact: '', email: '', role: '', ...r });
const isBlank = (r) => !r.name.trim() && !r.contact.trim() && !r.email.trim() && !r.role.trim();

const cell =
    'w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 ' +
    'focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 transition';

function Err({ children }) {
    if (!children) return null;
    return (
        <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-red-500">
            <AlertCircle className="h-3 w-3 shrink-0" /> {children}
        </p>
    );
}

export default function BulkStaffModal({ isOpen, onClose, passportTopics = [], publicToken, leaderKey }) {
    const [step, setStep] = useState(1);
    const [read, setRead] = useState([]);
    const [pasteOpen, setPasteOpen] = useState(false);
    const [pasteText, setPasteText] = useState('');
    const [pasteNote, setPasteNote] = useState('');
    const listEnd = useRef(null);

    const form = useForm({ passport_topics: [], staff: [blankRow(), blankRow()] });
    const { data, setData, errors, processing } = form;

    const ticked = data.passport_topics;
    const allTicked = passportTopics.length > 0 && passportTopics.every((t) => ticked.includes(t.id));
    const rows = data.staff;
    const filled = rows.filter((r) => !isBlank(r));

    useEffect(() => {
        if (!isOpen) return;
        setStep(1);
        setRead([]);
        setPasteOpen(false);
        setPasteText('');
        setPasteNote('');
        form.setData({ passport_topics: [], staff: [blankRow(), blankRow()] });
        form.clearErrors();
    }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (errors.passport_topics) setStep(1);
    }, [errors.passport_topics]);

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKey = (e) => e.key === 'Escape' && !processing && onClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [isOpen, onClose, processing]);

    if (!isOpen) return null;

    // ---- rows
    const updateRow = (i, field, value) => {
        setData('staff', rows.map((r, n) => (n === i ? { ...r, [field]: value } : r)));
        if (errors[`staff.${i}.${field}`]) form.clearErrors(`staff.${i}.${field}`);
    };
    const removeRow = (i) => {
        const next = rows.filter((_, n) => n !== i);
        setData('staff', next.length ? next : [blankRow()]);
        form.clearErrors(); // row errors are keyed by position, so they no longer line up
    };
    const addRow = () => {
        if (rows.length >= BULK_LIMIT) return;
        setData('staff', [...rows, blankRow()]);
        setTimeout(() => listEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 50);
    };

    const applyPaste = () => {
        const parsed = parseStaffList(pasteText);
        if (!parsed.length) {
            setPasteNote('No names found. Put one person on each line.');
            return;
        }
        const kept = rows.filter((r) => !isBlank(r));
        const room = BULK_LIMIT - kept.length;
        const added = parsed.slice(0, Math.max(room, 0)).map((p) => blankRow(p));
        setData('staff', [...kept, ...added].length ? [...kept, ...added] : [blankRow()]);
        form.clearErrors();
        setPasteText('');
        setPasteOpen(false);
        setPasteNote(
            parsed.length > added.length
                ? `${added.length} added. ${parsed.length - added.length} left out: at most ${BULK_LIMIT} at a time.`
                : `${added.length} ${added.length === 1 ? 'person' : 'people'} added from your list. Check the details below.`
        );
    };

    // ---- checks before sending (the server checks again)
    const phoneCount = filled.reduce((m, r) => {
        const d = localDigits(r.contact);
        if (d) m[d] = (m[d] || 0) + 1;
        return m;
    }, {});
    const localIssue = (r) => {
        if (isBlank(r)) return {};
        const out = {};
        if (!r.name.trim()) out.name = 'Name is required.';
        if (!r.contact.trim()) out.contact = 'Phone number is required.';
        else if (!localDigits(r.contact)) out.contact = 'Enter a valid Malaysian phone number, e.g. 012-345 6789.';
        else if (phoneCount[localDigits(r.contact)] > 1) out.contact = 'This phone number is in the list twice.';
        return out;
    };
    const issues = rows.map(localIssue);
    const issueCount = issues.filter((x) => Object.keys(x).length).length;
    const canSend = filled.length > 0 && filled.length <= BULK_LIMIT && issueCount === 0;

    const submit = (e) => {
        e.preventDefault();
        if (step === 1) {
            if (allTicked) setStep(2);
            return;
        }
        if (!canSend) return;

        // drop empty rows first so the server's row numbers match what is on screen
        const clean = rows.filter((r) => !isBlank(r));
        setData('staff', clean);
        const count = clean.length;
        // transform() returns nothing in Inertia 2, so it cannot be chained with post()
        form.transform((d) => ({
            passport_topics: d.passport_topics,
            leader_key: leaderKey,
            staff: clean.map(({ _key, ...r }) => r),
        }));
        form.post(`/subcon/${publicToken}/staff/bulk`, {
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                showAlert.success(`${count} staff registered. Each one stays Pending until the Supervisor and Manager approve.`, 'Staff registered');
            },
            onError: (errs) => {
                if (!errs.passport_topics) showAlert.warning('Some rows need fixing. They are marked in red.', 'Check the list');
            },
        });
    };

    const serverRowErr = (i, f) => errors[`staff.${i}.${f}`];

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
            <div className="absolute inset-0 bg-black/60" onClick={() => !processing && onClose()} />
            <form onSubmit={submit} className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-2xl sm:rounded-3xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-brand-400">
                            {step === 1 ? <ShieldCheck className="h-5 w-5" /> : <Users className="h-5 w-5" />}
                        </span>
                        <div>
                            <h3 className="text-base font-extrabold text-gray-900">Register many staff</h3>
                            <p className="text-xs text-gray-500">{step === 1 ? 'Section 1 of 2 · Safety Passport briefing' : 'Section 2 of 2 · Worker list'}</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} disabled={processing} className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600" aria-label="Close">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex gap-1.5 px-5 pt-3">
                    {[1, 2].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${step >= n ? 'bg-brand-500' : 'bg-gray-200'}`} />)}
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                    {step === 1 && (
                        <>
                            <div className="flex gap-3 rounded-2xl border border-brand-300 bg-brand-100/60 p-3.5 text-sm text-ink-900">
                                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                                <div className="space-y-1">
                                    <p className="font-bold">Brief your workers first, then tick each topic once for the whole group.</p>
                                    <p className="text-xs italic text-gray-700">Beri taklimat kepada pekerja dahulu, kemudian tandakan setiap topik sekali untuk semua pekerja dalam senarai.</p>
                                </div>
                            </div>
                            <PassportChecklist
                                topics={passportTopics}
                                ticked={ticked}
                                onToggle={(id) => setData('passport_topics', ticked.includes(id) ? ticked.filter((x) => x !== id) : [...ticked, id])}
                                read={read}
                                onRead={(id) => setRead((r) => (r.includes(id) ? r : [...r, id]))}
                                error={errors.passport_topics}
                            />
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <p className="rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                                By registering, you confirm every worker below was briefed on all {passportTopics.length} Safety Passport topics.
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-extrabold text-gray-900">
                                    Workers <span className="font-semibold text-gray-400">{filled.length}/{BULK_LIMIT}</span>
                                </p>
                                <div className="flex gap-2">
                                    <button type="button" onClick={() => setPasteOpen((o) => !o)} className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${pasteOpen ? 'border-ink-900 bg-ink-900 text-brand-400' : 'border-gray-200 bg-white text-gray-700'}`}>
                                        <ClipboardPaste className="h-4 w-4" /> Paste list
                                    </button>
                                    <button type="button" onClick={addRow} disabled={rows.length >= BULK_LIMIT} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700 disabled:opacity-40">
                                        <Plus className="h-4 w-4" /> Add person
                                    </button>
                                </div>
                            </div>

                            {pasteOpen && (
                                <div className="space-y-2 rounded-2xl border border-gray-200 bg-gray-50 p-3.5">
                                    <p className="text-xs font-bold text-gray-700">Paste from Excel, Google Sheets or WhatsApp - one person per line.</p>
                                    <p className="text-[11px] italic text-gray-500">Tampal dari Excel, Google Sheets atau WhatsApp - satu orang satu baris.</p>
                                    <p className="text-[11px] text-gray-600">
                                        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-gray-800">Name, Phone, Role, Email</code>
                                        {' '}Role and email are optional. Name must come before role.
                                    </p>
                                    <details className="rounded-xl bg-white px-3 py-2 text-[11px] text-gray-600">
                                        <summary className="cursor-pointer font-bold text-gray-700">How to paste correctly / Panduan</summary>
                                        <ul className="mt-2 space-y-1">
                                            <li><span className="font-bold text-emerald-600">✓</span> Copy the columns straight from Excel or Sheets.</li>
                                            <li><span className="font-bold text-emerald-600">✓</span> Separate with a comma, ; or | - or just spaces: <span className="font-mono">Ahmad 012-345 6789 Welder</span></li>
                                            <li><span className="font-bold text-emerald-600">✓</span> Numbering (1. 2.) and a title row (Nama, Telefon…) are skipped.</li>
                                            <li><span className="font-bold text-red-500">✗</span> No comma inside a name.</li>
                                            <li><span className="font-bold text-red-500">✗</span> Don&rsquo;t paste a WhatsApp chat with its time and sender - copy the message text only.</li>
                                            <li><span className="font-bold text-red-500">✗</span> One Malaysian phone number per person, and nobody twice.</li>
                                            <li><span className="font-bold text-red-500">✗</span> At most {BULK_LIMIT} people at a time.</li>
                                        </ul>
                                        <p className="mt-2 text-gray-500">After &ldquo;Add to list&rdquo;, check each card and fix any marked in red.</p>
                                    </details>
                                    <textarea
                                        value={pasteText}
                                        onChange={(e) => { setPasteText(e.target.value); setPasteNote(''); }}
                                        rows={6}
                                        autoFocus
                                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-mono text-xs text-gray-900 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20"
                                        placeholder={'Ahmad bin Ali, 012-345 6789, Welder\nSiti Aminah, 011-1234 5678, Safety Officer, siti@company.com\nRaju a/l Muthu 013 444 5555 Rigger'}
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button type="button" onClick={() => { setPasteOpen(false); setPasteText(''); }} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600">Cancel</button>
                                        <button type="button" onClick={applyPaste} disabled={!pasteText.trim()} className="rounded-xl bg-ink-900 px-3 py-2 text-xs font-bold text-brand-400 disabled:opacity-40">Add to list</button>
                                    </div>
                                </div>
                            )}
                            {pasteNote && <p className="text-xs font-semibold text-gray-600">{pasteNote}</p>}
                            {errors.staff && <p className="text-xs font-medium text-red-500">{errors.staff}</p>}

                            <ol className="space-y-2.5">
                                {rows.map((r, i) => {
                                    const local = issues[i];
                                    const err = (f) => serverRowErr(i, f) || local[f];
                                    const bad = Object.keys(local).length > 0 || ['name', 'contact', 'email', 'role'].some((f) => serverRowErr(i, f));
                                    return (
                                        <li key={r._key} className={`rounded-2xl border-2 p-3 ${bad ? 'border-red-200 bg-red-50/30' : 'border-gray-200'}`}>
                                            <div className="mb-2 flex items-center justify-between">
                                                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-gray-100 px-1.5 text-[11px] font-extrabold text-gray-600">{i + 1}</span>
                                                <button type="button" onClick={() => removeRow(i)} className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500" aria-label={`Remove row ${i + 1}`}>
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                <div className="sm:col-span-2">
                                                    <input className={`${cell} ${err('name') ? 'border-red-300' : 'border-gray-200'}`} value={r.name} onChange={(e) => updateRow(i, 'name', e.target.value)} placeholder="Full name *" aria-label={`Row ${i + 1} full name`} />
                                                    <Err>{err('name')}</Err>
                                                </div>
                                                <div>
                                                    <PhoneInput className={`${cell} ${err('contact') ? 'border-red-300' : 'border-gray-200'}`} value={r.contact} onChange={(e) => updateRow(i, 'contact', e.target.value)} placeholder="Phone * 012-345 6789" aria-label={`Row ${i + 1} phone`} autoComplete="off" />
                                                    <Err>{err('contact')}</Err>
                                                </div>
                                                <div>
                                                    <input className={`${cell} ${err('role') ? 'border-red-300' : 'border-gray-200'}`} value={r.role} onChange={(e) => updateRow(i, 'role', e.target.value)} placeholder="Role (e.g. Welder)" aria-label={`Row ${i + 1} role`} />
                                                    <Err>{err('role')}</Err>
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <input type="email" className={`${cell} ${err('email') ? 'border-red-300' : 'border-gray-200'}`} value={r.email} onChange={(e) => updateRow(i, 'email', e.target.value)} placeholder="Email (optional)" aria-label={`Row ${i + 1} email`} />
                                                    <Err>{err('email')}</Err>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                            <div ref={listEnd} />
                            {rows.length < BULK_LIMIT && (
                                <button type="button" onClick={addRow} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 py-3 text-sm font-bold text-gray-500 hover:border-gray-300">
                                    <Plus className="h-4 w-4" /> Add person
                                </button>
                            )}
                            <p className="text-[11px] text-gray-400">Certificates can be added later from each person&rsquo;s details. Status stays Pending until the Supervisor and Manager approve.</p>
                        </>
                    )}
                </div>

                <div className="flex gap-3 border-t border-gray-100 p-4">
                    {step === 2 ? (
                        <button type="button" onClick={() => setStep(1)} disabled={processing} className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-gray-200 py-3 text-sm font-bold text-gray-700">
                            <ArrowLeft className="h-4 w-4" /> Back
                        </button>
                    ) : (
                        <button type="button" onClick={onClose} className="flex-1 rounded-2xl border border-gray-200 py-3 text-sm font-bold text-gray-700">Cancel</button>
                    )}
                    <button
                        type="submit"
                        disabled={processing || (step === 1 ? !allTicked : !canSend)}
                        title={step === 1 && !allTicked ? 'Read and tick every topic first' : step === 2 && issueCount ? `${issueCount} row(s) need fixing` : undefined}
                        className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-500 py-3 text-sm font-extrabold text-ink-900 shadow-md active:scale-95 transition disabled:opacity-50"
                    >
                        {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : step === 1 ? <ArrowRight className="h-4 w-4" /> : <Users className="h-4 w-4" />}
                        {step === 1 ? 'Next: worker list' : `Register ${filled.length || ''} staff`.replace('  ', ' ')}
                    </button>
                </div>
            </form>
        </div>
    );
}
