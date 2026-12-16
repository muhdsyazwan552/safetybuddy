import React from 'react';

// Colour sets for the raised (3D) status cards; the shape and depth come from .card-3d in app.css.
const TONES = {
    red: { gradient: 'from-rose-500 via-red-500 to-orange-500', edge: '#9F1239', number: 'text-white' },
    green: { gradient: 'from-emerald-400 via-green-500 to-teal-600', edge: '#065F46', number: 'text-white' },
    dark: { gradient: 'from-slate-600 via-slate-800 to-gray-950', edge: '#020617', number: 'text-brand-400' },
};

/**
 * A row of 3D gradient cards that count records by status; pressing one filters the list to it.
 * cards: [{ value, label, hint, count, Icon, tone: 'red' | 'green' | 'dark' }]; value '' means every status.
 */
export default function StatusCards({ cards, value, onChange }) {
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {cards.map(card => {
                const on = value === card.value;
                const tone = TONES[card.tone] ?? TONES.dark;
                const Icon = card.Icon;
                return (
                    <button
                        key={card.label}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onChange(card.value)}
                        style={{ '--card-edge': tone.edge }}
                        className={`card-3d group relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-left text-white ${tone.gradient} ${on ? 'outline outline-[3px] outline-offset-[3px] outline-brand-500' : ''}`}
                    >
                        {/* depth: gloss on the top half and two soft discs */}
                        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
                        <span aria-hidden className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/15 transition-transform duration-300 group-hover:scale-110" />
                        <span aria-hidden className="pointer-events-none absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-black/10" />

                        <span className="relative flex items-center justify-between gap-3">
                            <span className="flex min-w-0 items-center gap-3">
                                {Icon && (
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,.4),0_4px_10px_-4px_rgba(0,0,0,.4)] backdrop-blur-sm">
                                        <Icon className="h-6 w-6 drop-shadow" />
                                    </span>
                                )}
                                <span className="min-w-0">
                                    <span className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider drop-shadow-sm">
                                        {card.label}
                                        {on && <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal">Showing</span>}
                                    </span>
                                    {card.hint && <span className="mt-0.5 block text-xs font-medium opacity-85">{card.hint}</span>}
                                </span>
                            </span>
                            <span className={`text-4xl font-black tabular-nums [text-shadow:0_2px_0_rgba(0,0,0,.18),0_6px_14px_rgba(0,0,0,.25)] ${tone.number}`}>{card.count}</span>
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
