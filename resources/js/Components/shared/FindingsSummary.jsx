import React from "react";

const COLUMNS = [
  { key: "good", label: "Good", chip: "bg-emerald-100 text-emerald-800" },
  { key: "poor", label: "Poor", chip: "bg-red-100 text-red-700" },
  { key: "nonconformance", label: "Non-Conformance", chip: "bg-gray-200 text-gray-800" },
  { key: "clientcomplaint", label: "Client Complaint", chip: "bg-violet-100 text-violet-800" },
];

function Count({ value, chip }) {
  if (!value) return <span className="text-gray-300">0</span>;
  return <span className={`inline-block min-w-8 rounded-full px-2.5 py-0.5 font-bold tabular-nums ${chip}`}>{value}</span>;
}

function Stat({ label, value, note, tone }) {
  return (
    <div className={`min-w-0 rounded-xl px-4 py-3 ${tone}`}>
      <p className="text-xs font-semibold opacity-80">{label}</p>
      <p className="mt-0.5 truncate text-xl font-extrabold" title={String(value)}>{value}</p>
      <p className="text-xs opacity-80">{note}</p>
    </div>
  );
}

/** Findings per topic, worst first, so the reader sees where to act. data: { allTopics, topicMatrix, summary, total } */
export default function FindingsSummary({ data }) {
  const rows = (data?.allTopics ?? [])
    .map((topic) => {
      const counts = data.topicMatrix[topic];
      const issues = counts.poor + counts.nonconformance + counts.clientcomplaint;
      const total = issues + counts.good;
      return { topic, counts, issues, total, good: total ? Math.round((counts.good / total) * 100) : 0 };
    })
    .sort((a, b) => b.issues - a.issues || a.good - b.good || a.topic.localeCompare(b.topic));

  const issues = rows.reduce((sum, row) => sum + row.issues, 0);
  const worst = rows[0]?.issues > 0 ? rows[0] : null;
  const share = (value) => (data.total ? `${Math.round((value / data.total) * 100)}% of findings` : "");

  return (
    <div className="bg-white p-3 sm:p-6 rounded-xl shadow border">
      <h3 className="text-lg font-semibold text-gray-800">Findings Summary</h3>
      <p className="mt-1 text-sm text-gray-500">Topics with the most issues are listed first.</p>

      {rows.length === 0 ? (
        <p className="text-center text-gray-500 py-8">No findings data available</p>
      ) : (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Stat label="Focus on" value={worst ? worst.topic : "No issues found"}
              note={worst ? `${worst.issues} ${worst.issues === 1 ? "issue" : "issues"}` : "Keep up the good practice"}
              tone={worst ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"} />
            <Stat label="Needs attention" value={issues} note={share(issues)} tone="bg-amber-50 text-amber-900" />
            <Stat label="Good practice" value={data.summary.good.count} note={share(data.summary.good.count)} tone="bg-emerald-50 text-emerald-800" />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm text-gray-700">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left">Topic</th>
                  {COLUMNS.map((column) => <th key={column.key} className="px-3 py-3 text-center">{column.label}</th>)}
                  <th className="px-4 py-3 text-left">Good rate</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <tr key={row.topic}>
                    <td className={`border-l-4 px-4 py-3 font-semibold text-ink-900 ${row.issues ? "border-red-400" : "border-emerald-400"}`}>{row.topic}</td>
                    {COLUMNS.map((column) => (
                      <td key={column.key} className="px-3 py-3 text-center"><Count value={row.counts[column.key]} chip={column.chip} /></td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="w-28">
                        <span className="mb-1 block font-bold leading-none tabular-nums text-ink-900">{row.good}%</span>
                        <span aria-hidden="true" className="flex h-2.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-orange-200 to-rose-300">
                          <span className="rounded-full bg-gradient-to-r from-emerald-700 via-emerald-500 to-lime-400" style={{ width: `${row.good}%` }} />
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${row.issues ? "bg-red-600 text-white" : "bg-emerald-50 text-emerald-700"}`}>
                        {row.issues ? `Follow up (${row.issues})` : "All good"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="px-4 py-3">Total ({data.total} findings)</td>
                  {COLUMNS.map((column) => <td key={column.key} className="px-3 py-3 text-center tabular-nums">{data.summary[column.key].count}</td>)}
                  <td className="px-4 py-3">{data.total ? Math.round((data.summary.good.count / data.total) * 100) : 0}%</td>
                  <td className="px-4 py-3 text-center">{issues} to follow up</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
