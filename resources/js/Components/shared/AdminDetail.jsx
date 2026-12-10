// Building blocks of the company admin's record pages: a wide, desktop website layout.
// The reviewer / inspector portals keep their own narrow, phone-style pages.
import React from 'react';
import { FileText } from 'lucide-react';
import BackLink from '@/Components/shared/BackLink';
import PdfButton from '@/Components/shared/PdfButton';
import ImageViewer, { isImageUrl } from '@/Components/shared/ImageViewer';

export function PageHeader({ backHref, code, title, status, statusClass, pdfHref }) {
    return (
        <div className="space-y-3">
            <BackLink href={backHref} className="inline-block text-sm font-semibold text-slate-500 hover:text-blue-600">← Back to list</BackLink>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                    <p className="font-mono text-xs font-bold text-slate-500">{code}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{title}</h1>
                        <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusClass}`}>{status}</span>
                    </div>
                </div>
                {pdfHref && <PdfButton href={pdfHref} />}
            </div>
        </div>
    );
}

export function Card({ title, children }) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <h2 className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-widest text-slate-600">{title}</h2>
            <div className="p-5">{children}</div>
        </section>
    );
}

/** rows: [label, value, fullWidth] */
export function Fields({ rows, columns = 'sm:grid-cols-2 xl:grid-cols-3' }) {
    return (
        <dl className={`grid grid-cols-1 gap-x-8 gap-y-4 ${columns}`}>
            {rows.map(([label, value, wide]) => (
                <div key={label} className={wide ? 'col-span-full' : ''}>
                    <dt className="text-xs font-semibold text-slate-400">{label}</dt>
                    <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium text-slate-800">{value || '-'}</dd>
                </div>
            ))}
        </dl>
    );
}

export function Files({ files = [], label = 'Evidence', empty = 'No files attached.' }) {
    if (!files.length) return <p className="text-sm text-slate-500">{empty}</p>;

    return (
        <div className="flex flex-wrap gap-3">
            {files.map((src, n) => (isImageUrl(src) ? (
                <ImageViewer key={src} src={src} label={`${label} ${n + 1}`} className="h-32 w-44 overflow-hidden rounded-lg border border-slate-200">
                    <img src={src} alt={`${label} ${n + 1}`} className="h-full w-full object-cover" />
                </ImageViewer>
            ) : (
                <a key={src} href={src} target="_blank" rel="noreferrer" className="flex h-32 w-44 flex-col items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-semibold text-blue-600">
                    <FileText className="h-6 w-6" /> Open file {n + 1}
                </a>
            )))}
        </div>
    );
}

/** entries: { key, name, meta, text } */
export function History({ entries, empty }) {
    if (!entries.length) return <p className="text-sm text-slate-500">{empty}</p>;

    return (
        <ol className="space-y-4 border-l-2 border-slate-200 pl-4">
            {entries.map((e) => (
                <li key={e.key}>
                    <p className="text-sm font-bold text-slate-900">{e.name}</p>
                    <p className="text-xs text-slate-500">{e.meta}</p>
                    {e.text && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{e.text}</p>}
                </li>
            ))}
        </ol>
    );
}
