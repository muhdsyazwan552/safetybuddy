import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import {
    ChevronDown, Search, X, FileText, Mail, Phone, Play, Clock,
    BookOpen, Building2, BadgeCheck, ClipboardCheck, HardHat, Users, Monitor, Smartphone,
} from 'lucide-react';
import PublicNavbar from './PublicNavbar';
import PublicFooter from './PublicFooter';
import { FAQ_ROLES } from './faqContent';

const ROLE_ICON = {
    general: BookOpen,
    'company-admin': Building2,
    manager: BadgeCheck,
    supervisor: ClipboardCheck,
    inspector: HardHat,
    contractor: Users,
};

const CONTACT = { phone: '+60 16-886 5619', email: 'hello@sbcmeri.com' };

/** One answer: strings are paragraphs, arrays are bullet lists. */
function Answer({ blocks }) {
    return (
        <div className="space-y-3 text-[15px] leading-7 text-gray-700">
            {blocks.map((b, i) =>
                Array.isArray(b) ? (
                    <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-brand-600">
                        {b.map((li, j) => <li key={j}>{li}</li>)}
                    </ul>
                ) : (
                    <p key={i}>{b}</p>
                )
            )}
        </div>
    );
}

function Item({ id, q, a, open, onToggle, badge }) {
    return (
        <li className={`overflow-hidden rounded-2xl border bg-white transition ${open ? 'border-gray-300 shadow-sm' : 'border-gray-200'}`}>
            <button
                type="button"
                id={`${id}-q`}
                aria-expanded={open}
                aria-controls={`${id}-a`}
                onClick={onToggle}
                className="flex w-full items-start gap-3 px-5 py-4 text-left"
            >
                <span className="flex-1">
                    {badge && <span className="mb-1 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">{badge}</span>}
                    <span className="block text-[15px] font-semibold text-ink-900">{q}</span>
                </span>
                <ChevronDown className={`mt-0.5 h-5 w-5 shrink-0 text-gray-400 transition ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <div id={`${id}-a`} role="region" aria-labelledby={`${id}-q`} className="border-t border-gray-100 px-5 pb-5 pt-4">
                    <Answer blocks={a} />
                </div>
            )}
        </li>
    );
}

// who each video folder is for (folders are the S3 folders in config/tutorials.php)
const FOLDER_LABEL = { general: 'For everyone', inspector: 'Inspector', 'company-admin': 'Company Admin', manager: 'Manager', supervisor: 'Supervisor', contractor: 'Company leader (leader link)', worker: 'Workers (staff link)' };
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function VideoCard({ video, onPlay }) {
    return (
        <button type="button" onClick={() => onPlay(video)} className="group flex w-full gap-3 rounded-2xl border border-gray-200 bg-white p-2.5 text-left transition hover:border-gray-300 hover:shadow-sm">
            {/* phone videos are portrait; Company Admin videos are recorded on a computer (landscape) */}
            <span className={`relative shrink-0 overflow-hidden rounded-xl bg-ink-900 ${video.web ? 'aspect-video w-40 self-start' : 'aspect-[9/16] w-24'}`}>
                <img src={video.poster} alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                {/* frosted play button away from the video title on the poster: low and centred, or in the corner of a landscape one */}
                <span className={`absolute flex ${video.web ? 'bottom-1.5 right-1.5' : 'inset-x-0 bottom-2.5 justify-center'}`}>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white shadow-md ring-1 ring-inset ring-white/40 backdrop-blur-md transition group-hover:scale-110 group-hover:bg-white/30">
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                    </span>
                </span>
            </span>
            <span className="min-w-0 flex-1 py-1">
                <span className="block text-[15px] font-semibold text-ink-900">{video.title}</span>
                <span className="mt-1 block text-sm leading-5 text-gray-600">{video.summary}</span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gray-500"><Clock className="h-3.5 w-3.5" />{mmss(video.seconds)}</span>
            </span>
        </button>
    );
}

function VideoPlayer({ video, onClose }) {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label={video.title} onClick={onClose}>
            <div className={`flex max-h-full flex-col items-center ${video.web ? 'w-full max-w-5xl' : ''}`} onClick={(e) => e.stopPropagation()}>
                <div className="mb-3 flex w-full items-center justify-between gap-3 text-white">
                    <p className="truncate font-semibold">{video.title}</p>
                    <button type="button" onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/20" aria-label="Close video">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <video
                    key={video.slug}
                    src={video.url}
                    poster={video.poster}
                    controls
                    autoPlay
                    playsInline
                    className={`max-h-[calc(100dvh-6rem)] rounded-2xl bg-black ${video.web ? 'aspect-video w-full' : 'aspect-[9/16] w-auto max-w-full'}`}
                />
            </div>
        </div>
    );
}

const VIEW_GROUPS = [
    { web: true, label: 'Web view', hint: 'Recorded on a computer.', Icon: Monitor },
    { web: false, label: 'Mobile view', hint: 'Recorded on a phone.', Icon: Smartphone },
];

/** Video cards; when a list mixes computer and phone recordings, each kind gets its own heading. */
function VideoGrid({ videos, onPlay }) {
    const groups = VIEW_GROUPS.map((g) => ({ ...g, items: videos.filter((v) => Boolean(v.web) === g.web) })).filter((g) => g.items.length);
    return groups.map(({ label, hint, Icon, items }) => (
        <div key={label} className="mt-3 first:mt-0">
            {groups.length > 1 && (
                <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                    <Icon className="h-4 w-4 text-gray-500" />{label}
                    <span className="font-normal text-gray-500">· {hint}</span>
                </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
                {items.map((v) => <VideoCard key={v.slug} video={v} onPlay={onPlay} />)}
            </div>
        </div>
    ));
}

/** Video tutorials grouped by who they are for: one FAQ tab's videos, or the videos a search found. */
function VideoGuides({ videos, onPlay, groupBy = (v) => v.folder, label = (k) => FOLDER_LABEL[k] || k, className = 'mt-8' }) {
    const keys = [...new Set(videos.map(groupBy))];
    return (
        <div className={className}>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">Video guides</h2>
            <p className="mt-1 text-sm text-gray-500">Short videos that show every step.</p>
            {keys.map((k) => (
                <div key={k} className="mt-4">
                    {keys.length > 1 && <p className="mb-2 text-sm font-semibold text-ink-900">{label(k)}</p>}
                    <VideoGrid videos={videos.filter((v) => groupBy(v) === k)} onPlay={onPlay} />
                </div>
            ))}
        </div>
    );
}

const roleFromUrl = () => {
    if (typeof window === 'undefined') return FAQ_ROLES[0].key;
    const r = new URLSearchParams(window.location.search).get('role');
    return FAQ_ROLES.some((x) => x.key === r) ? r : FAQ_ROLES[0].key;
};

const text = (blocks) => blocks.flat().join(' ');

/** Help page: one tab per role, plus a search across every role. */
export default function Faq() {
    const [roleKey, setRoleKey] = useState(roleFromUrl);
    const [open, setOpen] = useState(() => new Set());
    const [query, setQuery] = useState('');
    const [playing, setPlaying] = useState(null);
    const closePlayer = useCallback(() => setPlaying(null), []);
    const videosByTab = usePage().props.videos || {};
    const tabsRef = useRef(null);
    // on phones the tabs scroll sideways: bring the chosen one into view
    useEffect(() => {
        const bar = tabsRef.current;
        const tab = bar?.querySelector(`[data-role="${roleKey}"]`);
        if (bar && tab && bar.scrollWidth > bar.clientWidth) {
            bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
        }
    }, [roleKey]);

    const role = FAQ_ROLES.find((r) => r.key === roleKey) || FAQ_ROLES[0];

    // keep ?role= in the address so a tab can be shared as a link
    useEffect(() => {
        const url = new URL(window.location.href);
        if (roleKey === FAQ_ROLES[0].key) url.searchParams.delete('role');
        else url.searchParams.set('role', roleKey);
        window.history.replaceState(window.history.state, '', url);
    }, [roleKey]);

    const toggle = (id) => setOpen((s) => {
        const next = new Set(s);
        next.has(id) ? next.delete(id) : next.add(id);
        return next;
    });

    const q = query.trim().toLowerCase();
    const results = useMemo(() => {
        if (!q) return [];
        const words = q.split(/\s+/);
        return FAQ_ROLES.flatMap((r) =>
            r.groups.flatMap((g, gi) =>
                g.items
                    .map((it, ii) => ({ ...it, id: `${r.key}-${gi}-${ii}`, role: r.label }))
                    .filter((it) => {
                        const hay = `${it.q} ${text(it.a)}`.toLowerCase();
                        return words.every((w) => hay.includes(w));
                    })
            )
        );
    }, [q]);

    // videos whose title, summary or audience match every search word, in FAQ tab order
    const videoResults = useMemo(() => {
        if (!q) return [];
        const words = q.split(/\s+/);
        return FAQ_ROLES.flatMap((r) =>
            (videosByTab[r.key] || [])
                .map((v) => ({ ...v, tab: r.key, tabLabel: r.label }))
                .filter((v) => {
                    const hay = `${v.title} ${v.summary} ${FOLDER_LABEL[v.folder] || ''} ${r.label}`.toLowerCase();
                    return words.every((w) => hay.includes(w));
                })
        );
    }, [q, videosByTab]);

    const pickRole = (key) => {
        setRoleKey(key);
        setQuery('');
    };

    return (
        <>
            <Head title="FAQ & user guide · Safety Buddy" />
            <div className="min-h-screen bg-[#F8F8F5] text-ink-900">
                <PublicNavbar />

                {/* header: title and search */}
                <main className="mx-auto max-w-5xl px-4 pt-8 sm:px-8 sm:pt-10">
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">FAQ &amp; user guide</h1>
                    <p className="mt-1.5 text-sm text-gray-600 sm:text-base">How to use Safety Buddy, by role. Choose your role, or search every question.</p>

                    <div className="relative mt-5 max-w-xl">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            inputMode="search"
                            enterKeyHint="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search, e.g. password, approve, paste list…"
                            aria-label="Search the FAQ"
                            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-11 pr-10 text-sm shadow-sm placeholder:text-gray-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20"
                        />
                        {query && (
                            <button type="button" onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-gray-400 hover:bg-gray-100" aria-label="Clear search">
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </main>

                {/* role tabs: small pills with the role's icon */}
                <div className="sticky top-[88px] z-30 mt-4 bg-[#F8F8F5]/90 backdrop-blur-md">
                    <div className="mx-auto max-w-5xl px-4 sm:px-8">
                        <div ref={tabsRef} role="tablist" aria-label="Roles" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
                            {FAQ_ROLES.map((r) => {
                                const active = !q && r.key === roleKey;
                                const Icon = ROLE_ICON[r.key] || BookOpen;
                                return (
                                    <button
                                        key={r.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => pickRole(r.key)}
                                        data-role={r.key}
                                        className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold shadow-sm transition active:translate-y-px active:shadow-none ${active ? 'border-brand-500 bg-brand-400 text-ink-900 shadow-brand-500/30' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50 hover:text-ink-900'}`}
                                    >
                                        <Icon className={`h-4 w-4 ${active ? 'text-ink-900' : 'text-gray-500'}`} />
                                        {r.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <section className="mx-auto max-w-5xl px-4 pb-16 pt-4 sm:px-8">
                    {q ? (
                        <>
                            <p className="text-sm text-gray-500">
                                <b className="text-ink-900">{results.length}</b> {results.length === 1 ? 'answer' : 'answers'}
                                {videoResults.length > 0 && <> and <b className="text-ink-900">{videoResults.length}</b> {videoResults.length === 1 ? 'video' : 'videos'}</>}
                                {' '}for &ldquo;{query.trim()}&rdquo;
                            </p>
                            {videoResults.length > 0 && (
                                <VideoGuides videos={videoResults} onPlay={setPlaying} groupBy={(v) => v.tab} label={(k) => videoResults.find((v) => v.tab === k)?.tabLabel || k} className="mt-4" />
                            )}
                            {results.length === 0 && videoResults.length === 0 ? (
                                <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
                                    <p className="font-semibold">No answers found.</p>
                                    <p className="mt-1 text-sm text-gray-500">Try another word, or contact us below.</p>
                                </div>
                            ) : results.length > 0 && (
                                <>
                                    {videoResults.length > 0 && <h2 className="mt-8 text-sm font-semibold uppercase tracking-wider text-gray-500">Answers</h2>}
                                    <ul className={`${videoResults.length > 0 ? 'mt-3' : 'mt-4'} space-y-3`}>
                                        {results.map((it) => (
                                            <Item key={it.id} id={it.id} q={it.q} a={it.a} badge={it.role} open={open.has(it.id)} onToggle={() => toggle(it.id)} />
                                        ))}
                                    </ul>
                                </>
                            )}
                        </>
                    ) : (
                        <div role="tabpanel" aria-label={role.label} className="[&>*:first-child]:mt-2">
                            {videosByTab[role.key]?.length > 0 && <VideoGuides videos={videosByTab[role.key]} onPlay={setPlaying} />}

                            {role.groups.map((g, gi) => (
                                <div key={g.title} className="mt-8">
                                    <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">{g.title}</h2>
                                    <ul className="mt-3 space-y-3">
                                        {g.items.map((it, ii) => {
                                            const id = `${role.key}-${gi}-${ii}`;
                                            return <Item key={id} id={id} q={it.q} a={it.a} open={open.has(id)} onToggle={() => toggle(id)} />;
                                        })}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="mt-14 grid gap-4 rounded-2xl border border-gray-200 bg-white p-6 sm:grid-cols-[1fr_auto] sm:items-center">
                        <div>
                            <p className="text-lg font-semibold">Still need help?</p>
                            <p className="mt-1 text-sm text-gray-600">Read the full system guide, or contact us.</p>
                            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                                <a href={`tel:${CONTACT.phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-2 hover:text-brand-700"><Phone className="h-4 w-4 text-brand-700" />{CONTACT.phone}</a>
                                <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 hover:text-brand-700"><Mail className="h-4 w-4 text-brand-700" />{CONTACT.email}</a>
                            </div>
                        </div>
                        <a href="/docs/safety-buddy-cmeri-guide.pdf" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-5 py-3 text-sm font-semibold text-brand-400">
                            <FileText className="h-4 w-4" /> System Guide (PDF)
                        </a>
                    </div>
                </section>

                <PublicFooter />
            </div>
            {playing && <VideoPlayer video={playing} onClose={closePlayer} />}
        </>
    );
}
