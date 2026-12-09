import React from "react";

const RANKS = {
  GOLD: "bg-yellow-100 text-yellow-800 ring-yellow-300",
  SILVER: "bg-slate-100 text-slate-700 ring-slate-300",
  BRONZE: "bg-orange-100 text-orange-800 ring-orange-300",
};

const percent = ({ sampled, not_registered }) => ((sampled - not_registered) / sampled) * 100;
// 89.96% must not read as "90%" next to a SILVER badge
const show = (value) => `${Math.floor(value * 10) / 10}%`;

function rankOf(value, settings) {
  if (!settings.show_rank) return null;
  if (value >= settings.gold_min) return "GOLD";
  return value >= settings.silver_min ? "SILVER" : "BRONZE";
}

function Badge({ rank }) {
  if (!rank) return null;
  return <span className={`inline-block w-16 shrink-0 rounded-full py-0.5 text-center text-[11px] font-bold ring-1 ring-inset ${RANKS[rank]}`}>{rank}</span>;
}

const DEPTH = 8;

// left-to-right colour blend with a soft shine over the upper half, so the front face looks rounded
const shine = "linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 55%, rgba(0,0,0,0.10) 100%)";
const GREEN = "linear-gradient(90deg, #047857 0%, #10b981 50%, #a3e635 100%)";
const RED = "linear-gradient(90deg, #fb923c 0%, #f43f5e 100%)";

/** A solid horizontal bar: front, lit top face and a darker right end. */
function Bar3DRow({ value }) {
  const segments = [
    { key: "yes", width: value, front: GREEN, top: "linear-gradient(90deg, #34d399, #d9f99d)", side: "linear-gradient(180deg, #65a30d, #3f6212)" },
    { key: "no", width: 100 - value, front: RED, top: "linear-gradient(90deg, #fed7aa, #fda4af)", side: "linear-gradient(180deg, #be123c, #881337)" },
  ].filter((segment) => segment.width > 0);
  const end = segments[segments.length - 1];

  return (
    <span aria-hidden="true" className="block" style={{ paddingTop: DEPTH, paddingRight: DEPTH }}>
      <span className="relative flex h-5 drop-shadow-[0_4px_3px_rgba(0,0,0,0.18)]">
        {segments.map((segment) => (
          <span key={segment.key} className="relative h-full" style={{ width: `${segment.width}%`, backgroundImage: `${shine}, ${segment.front}` }}>
            <span className="absolute bottom-full left-0 w-full origin-bottom-left" style={{ height: DEPTH, backgroundImage: segment.top, transform: "skewX(-45deg)" }} />
          </span>
        ))}
        <span className="absolute left-full top-0 h-full origin-top-left" style={{ width: DEPTH, backgroundImage: end.side, transform: "skewY(-45deg)" }} />
      </span>
    </span>
  );
}

/** Safety Passport compliance per contractor. rows: [{ project_id, subcon_id, name, sampled, not_registered }] */
export default function SpComplianceChart({ rows, settings }) {
  const contractors = Object.values(
    rows.reduce((all, row) => {
      const item = (all[row.subcon_id] ??= { id: row.subcon_id, name: row.name, sampled: 0, not_registered: 0 });
      item.sampled += row.sampled;
      item.not_registered += row.not_registered;
      return all;
    }, {}),
  ).sort((a, b) => percent(b) - percent(a) || b.sampled - a.sampled);

  const total = contractors.reduce(
    (sum, c) => ({ sampled: sum.sampled + c.sampled, not_registered: sum.not_registered + c.not_registered }),
    { sampled: 0, not_registered: 0 },
  );

  return (
    <div className="bg-white rounded-xl shadow p-3 sm:p-6 border">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Safety Passport Compliance (Contractor)</h2>
          <p className="mt-1 text-sm text-gray-500">Registered workers out of workers sampled.</p>
        </div>
        {total.sampled > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">Overall</span>
            <span className="text-3xl font-extrabold tabular-nums text-ink-900">{show(percent(total))}</span>
            <Badge rank={rankOf(percent(total), settings)} />
          </div>
        )}
      </div>

      {contractors.length === 0 ? (
        <p className="py-10 text-center text-gray-500">No Safety Passport sampling recorded yet</p>
      ) : (
        <>
          <ul className="mt-5 max-h-96 space-y-4 overflow-y-auto pr-1">
            {contractors.map((c) => (
              <li key={c.id} className="grid items-center gap-x-2 gap-y-1.5 sm:grid-cols-[9.5rem_minmax(0,1fr)_12rem]">
                <span className="truncate text-sm font-semibold text-ink-900" title={c.name}>{c.name}</span>
                <Bar3DRow value={percent(c)} />
                <span className="flex items-center justify-between gap-2 text-sm tabular-nums">
                  <span><b className="text-ink-900">{show(percent(c))}</b> <span className="text-gray-500">({c.sampled - c.not_registered}/{c.sampled})</span></span>
                  <Badge rank={rankOf(percent(c), settings)} />
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-gray-100 pt-4 text-xs text-gray-600 sm:text-sm">
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ backgroundImage: GREEN }} />Registered</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ backgroundImage: RED }} />Not registered</span>
            {settings.show_rank && (
              <span className="text-gray-500">
                Gold ≥ {settings.gold_min}% · Silver ≥ {settings.silver_min}% · Bronze below {settings.silver_min}%
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
