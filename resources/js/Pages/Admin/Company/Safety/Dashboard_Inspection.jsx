import React, { useState, useMemo } from "react";
import { Head, Link } from "@inertiajs/react";
import AppLayout from "@/Pages/Admin/Company/Safety/Layout";
import useIsMobile from "@/Components/shared/useIsMobile";
import Bar3D from "@/Components/shared/Bar3D";
import Pie3D from "@/Components/shared/Pie3D";
import SpComplianceChart from "@/Components/shared/SpComplianceChart";
import FindingsSummary from "@/Components/shared/FindingsSummary";
import { ClipboardList, Clock, Flag, TriangleAlert } from "lucide-react";
import {
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";

// raised 3D gradient cards (shape and depth from .card-3d in app.css); `dark` = dark text on a light gradient
const inspectionCards = [
  { key: "inspections", label: "Total Inspections", Icon: ClipboardList, gradient: "from-yellow-300 via-amber-400 to-orange-400", edge: "#B45309", dark: true },
  { key: "incomplete", label: "Incomplete Inspections", caption: "to be completed", Icon: Clock, gradient: "from-sky-400 via-sky-500 to-cyan-600", edge: "#075985" },
  { key: "cases", label: "Open NC / CC Cases", Icon: Flag, gradient: "from-violet-500 via-purple-500 to-fuchsia-600", edge: "#6B21A8" },
  { key: "incidents", label: "Incomplete Incidents", caption: "to be completed", Icon: TriangleAlert, gradient: "from-rose-500 via-red-500 to-orange-500", edge: "#9F1239" },
];

function StatusBreakdown({ stages, total }) {
  return (
    <div className="mt-3">
      <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-white/90 p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,.25)]">
        {stages.filter(({ count }) => count > 0).map(({ label, count, color }) => (
          <span key={label} className={`rounded-full ${color}`} style={{ width: `${(count / total) * 100}%` }} />
        ))}
      </div>
      <dl className="mt-3 divide-y divide-white/20 text-xs">
        {stages.map(({ label, count, color }) => (
          <div key={label} className="flex items-center justify-between gap-2 py-1.5">
            <dt className={`flex items-center gap-2 font-medium text-white ${count > 0 ? "" : "opacity-70"}`}>
              <span aria-hidden="true" className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-white shadow-sm">
                <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
              </span>
              {label}
            </dt>
            <dd className={`min-w-7 rounded-full px-2 py-0.5 text-center font-bold tabular-nums ${count > 0 ? "bg-white text-ink-900 shadow-sm" : "bg-white/15 text-white/80"}`}>{count}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const periods = [
  { value: "all", label: "All time" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
];

// first day of the chosen period as YYYY-MM-DD ("" = no limit); the week starts on Monday
function periodStart(period) {
  if (period === "all") return "";
  const date = new Date();
  if (period === "week") date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  if (period === "month") date.setDate(1);
  if (period === "year") date.setMonth(0, 1);
  const two = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

const inPeriod = (value, start) => !start || String(value ?? "").slice(0, 10) >= start;

const Dashboard_Inspection = ({
  title,
  auth,
  inspections = [],
  projects = [],
  all_companies = [],
  topics = [],
  inspection_categories = [],
  project_chart_data = [],
  executor_chart_data = [],
  findings_summary = {},
  topic_chart_data = [],
  dashboard_cards = {},
  sp_sampling = [],
  sp_rating = {},
}) => {
  const isMobile = useIsMobile();
  const [dateRange, setDateRange] = useState("all");
  const start = periodStart(dateRange);
  // const [statusFilter, setStatusFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const {
    month = 0,
    week = 0,
    incomplete = 0,
    inspection_verified: inspectionVerified = 0,
    inspection_returned: inspectionReturned = 0,
    nc = 0,
    cc = 0,
    cases_replied: casesReplied = 0,
    cases_returned: casesReturned = 0,
    incidents = 0,
    incidents_in_progress: incidentsInProgress = 0,
  } = (projectFilter === "all"
    ? dashboard_cards.all
    : dashboard_cards.by_project?.[projectFilter]) ?? {};
  const cardTotals = { incomplete, cases: nc + cc, incidents };
  const cardStages = {
    incomplete: [
      { label: "Pending Supervisor verification", count: incomplete - inspectionVerified - inspectionReturned, color: "bg-amber-400" },
      { label: "Pending Manager approval", count: inspectionVerified, color: "bg-sky-700" },
      { label: "Returned", count: inspectionReturned, color: "bg-rose-500" },
    ],
    cases: [
      { label: "Awaiting reply", count: cardTotals.cases - casesReplied - casesReturned, color: "bg-amber-400" },
      { label: "Reply received", count: casesReplied, color: "bg-sky-700" },
      { label: "Returned", count: casesReturned, color: "bg-rose-500" },
    ],
    incidents: [
      { label: "Awaiting review", count: incidents - incidentsInProgress, color: "bg-amber-400" },
      { label: "In progress", count: incidentsInProgress, color: "bg-sky-700" },
    ],
  };

  const [chartType, setChartType] = useState("compliance");

  // process inspections for charts
  const { stats, chartData, evaluationData, recentInspections, topicChartData } = useMemo(() => {


    const filteredInspections = inspections.filter(
      (inspection) =>
        (projectFilter === "all" || inspection.project?.id === projectFilter) &&
        inPeriod(inspection.inspection_date, start)
    );


    const filteredExecutorData = executor_chart_data
      .filter(company =>
        projectFilter === "all" || company.project_ids.includes(Number(projectFilter))
      )
      .map(company => {
        const companyInspections = filteredInspections.filter(
          i =>
            i.subcon_company_id === company.company_id && // ✅ was i.company_id
            (projectFilter === "all" || i.project?.id === Number(projectFilter))
        );

        const total = companyInspections.length;
        const good = companyInspections.filter(i => i.evaluation === "good").length;
        const poor = companyInspections.filter(i => i.evaluation === "poor").length;
        const nonConformance = companyInspections.filter(i => i.evaluation === "nonconformance").length;
        const clientComplaints = companyInspections.filter(i => i.evaluation === "clientcomplaint").length;
        const compliantCount = good + poor + nonConformance + clientComplaints;

        return {
          ...company,
          total,
          good,
          poor,
          nonConformance,
          clientComplaints,
          // Bar dataKeys are lowercase; recompute them here so they respect the
          // selected project (the backend values are unfiltered by project).
          nonconformance: nonConformance,
          clientcomplaint: clientComplaints,
          compliant_count: compliantCount,
          compliance_rate: total > 0 ? Math.round((compliantCount / total) * 100) : 0,
        };
      });


    const complianceData = filteredExecutorData;
    const projectsData = project_chart_data;
    const displayData = chartType === "compliance" ? complianceData : projectsData;

    const totalInspections = filteredInspections.length;
    const goodInspections = filteredInspections.filter(i => i.evaluation === "good").length;
    const poorInspections = filteredInspections.filter(i => i.evaluation === "poor").length;
    const nonConformance = filteredInspections.filter(i => i.evaluation === "nonconformance").length;
    const clientComplaints = filteredInspections.filter(i => i.evaluation === "clientcomplaint").length;

    const evaluationDistribution = [
      { name: "Good", value: goodInspections },
      { name: "Poor", value: poorInspections },
      { name: "Non-conformance", value: nonConformance },
      { name: "Client Complaint", value: clientComplaints },
    ].filter((item) => item.value > 0);

    // one bar per inspection category (C01-C10), not per item - there are 160 items
    const topicChartData = [];
    const blank = (name) => ({ name, good: 0, poor: 0, nonconformance: 0, clientcomplaint: 0, total: 0 });
    const categoryMap = {};
    inspection_categories.forEach((c) => {
      categoryMap[c.id] = blank(c.name);
    });
    const otherKey = 'other';

    filteredInspections.forEach((inspection) => {
      const catId = inspection.topic?.inspection_category_id;
      const key = catId && categoryMap[catId] ? catId : otherKey;
      if (key === otherKey && !categoryMap[otherKey]) {
        categoryMap[otherKey] = blank('Other (older topics)');
      }
      const evaluation = inspection.evaluation;
      if (evaluation && categoryMap[key][evaluation] !== undefined) {
        categoryMap[key][evaluation] += 1;
        categoryMap[key].total += 1;
      }
    });

    Object.values(categoryMap).forEach((c) => topicChartData.push(c));

    return {
      stats: {
        total: totalInspections,
        good: goodInspections,
        poor: poorInspections,
        nonConformance,
        clientComplaints,
        complianceRate:
          totalInspections > 0
            ? Math.round((goodInspections / totalInspections) * 100)
            : 0,
      },
      chartData: displayData,
      evaluationData: evaluationDistribution,
      recentInspections: filteredInspections.slice(0, 10),
      topicChartData: topicChartData,
    };
  }, [inspections, projects, start, projectFilter, executor_chart_data, project_chart_data, chartType, topics, topic_chart_data]);

  // Add this function to process findings data
  const processFindingsData = (summaryData) => {
    if (!summaryData || !summaryData.summary) return null;

    const { summary, total } = summaryData;

    // Get unique topics across all evaluation types
    const allTopics = new Set();
    Object.values(summary).forEach(evaluation => {
      evaluation.topics.forEach(topic => {
        if (topic) allTopics.add(topic);
      });
    });

    // Create a matrix of counts by evaluation type and topic
    const topicMatrix = {};
    Array.from(allTopics).forEach(topic => {
      topicMatrix[topic] = {
        good: 0,
        poor: 0,
        nonconformance: 0,
        clientcomplaint: 0,
      };
    });

    // Populate the matrix with actual counts
    inspections.forEach(inspection => {
      if (inspection.topic && inspection.topic.name && inspection.evaluation) {
        const topicName = inspection.topic.name;
        const evaluation = inspection.evaluation;

        if (topicMatrix[topicName] && topicMatrix[topicName][evaluation] !== undefined) {
          topicMatrix[topicName][evaluation] += 1;
        }
      }
    });

    return {
      summary,
      total,
      topicMatrix,
      allTopics: Array.from(allTopics).sort(),
    };
  };

  // Replace processFindingsData + findingsData entirely with this:

  const findingsData = useMemo(() => {
    // Build topic matrix from filtered inspections (not the raw prop)
    // so the table always matches the current projectFilter
    const filteredForFindings = inspections.filter(
      (i) =>
        (projectFilter === 'all' || i.project?.id === Number(projectFilter)) &&
        inPeriod(i.inspection_date, start)
    );

    const allTopics = new Set(filteredForFindings.map((i) => i.topic?.name).filter(Boolean));
    if (allTopics.size === 0) return null;

    const topicMatrix = {};
    allTopics.forEach(topic => {
      topicMatrix[topic] = { good: 0, poor: 0, nonconformance: 0, clientcomplaint: 0 };
    });

    filteredForFindings.forEach(inspection => {
      const topicName = inspection.topic?.name;
      const evaluation = inspection.evaluation;
      if (topicName && topicMatrix[topicName] && evaluation) {
        topicMatrix[topicName][evaluation] += 1;
      }
    });

    // Recalculate summary counts from filteredForFindings (not PHP counts)
    const evaluations = ['good', 'poor', 'nonconformance', 'clientcomplaint'];
    const liveSummary = {};
    evaluations.forEach(ev => {
      liveSummary[ev] = {
        count: filteredForFindings.filter(i => i.evaluation === ev).length,
      };
    });

    return {
      summary: liveSummary,
      total: filteredForFindings.length,
      topicMatrix,
      allTopics: Array.from(allTopics).sort(),
    };
  }, [inspections, projectFilter, start]);


  return (
    <AppLayout user={auth.user}>
      <Head title={title} />

      <div className="p-6 space-y-8">

        <section
          aria-label="Inspection and incident summary"
          aria-live="polite"
          className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {inspectionCards.map(({ key, label, caption, Icon, gradient, edge, dark }) => (
            <div
              key={key}
              style={{ "--card-edge": edge }}
              className={`card-3d group relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-gradient-to-br p-4 pt-5 pb-6 ${gradient} ${dark ? "text-ink-950" : "text-white"}`}
            >
              {/* depth: gloss on the top half and two soft discs */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent" />
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/15 transition-transform duration-300 group-hover:scale-110" />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-14 -left-10 h-32 w-32 rounded-full bg-black/10" />

              <h2 className="relative flex min-h-9 items-center gap-2.5 text-sm font-extrabold leading-tight drop-shadow-sm">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,.45),0_4px_10px_-4px_rgba(0,0,0,.45)] ${dark ? "bg-ink-900 text-brand-400" : "bg-white/20 backdrop-blur-sm"}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                {label}
              </h2>
              {key === "inspections" ? (
                <dl className="relative mt-4 grid flex-1 grid-rows-2 gap-2.5">
                  {[
                    ["This week", week, dashboard_cards.week_label],
                    ["This month", month, dashboard_cards.month_label],
                  ].map(([period, count, dateLabel]) => (
                    <div key={period} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-xl border border-white/50 bg-white/35 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.6),0_6px_12px_-8px_rgba(0,0,0,.45)] backdrop-blur-sm">
                      <dt className="text-[13px] font-extrabold leading-tight tracking-tight">
                        {period}
                        {dateLabel && <span className="mt-1 block text-[11px] font-semibold leading-snug tracking-normal tabular-nums opacity-75">{dateLabel}</span>}
                      </dt>
                      <dd className="text-4xl font-black leading-none tracking-tight tabular-nums [text-shadow:0_2px_0_rgba(255,255,255,.5)]">{count}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="relative">
                  <div className="mt-3 flex h-20 flex-col items-center justify-center gap-1.5">
                    <p className="text-5xl font-black leading-none tabular-nums [text-shadow:0_2px_0_rgba(0,0,0,.18),0_6px_14px_rgba(0,0,0,.25)]">{cardTotals[key]}</p>
                    {key === "cases" ? (
                      <p className="flex gap-1.5 text-xs font-bold">
                        <span className="rounded-full bg-white/25 px-2.5 py-0.5">{nc} NC</span>
                        <span className="rounded-full bg-white/25 px-2.5 py-0.5">{cc} CC</span>
                      </p>
                    ) : (
                      <p className="text-xs font-medium opacity-85">{caption}</p>
                    )}
                  </div>
                  <StatusBreakdown stages={cardStages[key]} total={cardTotals[key]} />
                </div>
              )}
            </div>
          ))}
        </section>
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">{title}</h1>
            <p className="text-gray-600 mt-1">
              Comprehensive overview of inspection activities
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <select
              value={projectFilter}
              onChange={(e) => {
                const val = e.target.value === "all" ? "all" : Number(e.target.value);
                console.log("Selected project filter:", val);
                setProjectFilter(val);
              }}
              aria-label="Project"
              className="select-3d w-full sm:w-60 cursor-pointer rounded-xl py-2 pl-4 pr-10 font-medium text-gray-700 focus:outline-none"
            >
              <option value="all" className="text-gray-500">
                All Projects
              </option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              aria-label="Period for charts and findings"
              className="select-3d w-full sm:w-44 cursor-pointer rounded-xl py-2 pl-4 pr-10 font-medium text-gray-700 focus:outline-none"
            >
              {periods.map((period) => (
                <option key={period.value} value={period.value}>{period.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Bar Chart Inspection by Compliance*/}
          <div className="min-w-0 bg-white rounded-xl shadow p-3 sm:p-6 border">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              {chartType === "compliance"
                ? "Inspections by Compliance (Contractor)"
                : "Inspections by Project"}
            </h2>
            <div className="overflow-x-auto pb-2"><div style={{ minWidth: Math.max(320, chartData.length * (isMobile ? 64 : 80)) }}>
<ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={chartData}
                barSize={isMobile ? 22 : 30}
                margin={{ top: 20, right: isMobile ? 10 : 30, left: isMobile ? 0 : 20, bottom: chartType === "compliance" ? 60 : 40 }}
              >
                <defs>
                  <linearGradient id="colorBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FBD926" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#CA8A04" stopOpacity={0.9} />
                  </linearGradient>
                  <linearGradient id="complianceBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.9} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  dataKey={chartType === "compliance" ? "name" : "short_name"}
                  tick={{ fill: "#6b7280", fontSize: chartType === "compliance" ? 10 : 12 }}
                  angle={chartType === "compliance" ? -45 : 0}
                  textAnchor={chartType === "compliance" ? "end" : "middle"}
                  height={chartType === "compliance" ? 60 : 40}
                />

                <YAxis
                  domain={[
                    0,
                    chartType === "compliance"
                      ? Math.max(...chartData.map(d => d.compliant_count || 0))
                      : Math.max(...chartData.map(d => d.count || 0))
                  ]}
                  allowDecimals={false}
                />

                <Tooltip
                  formatter={(value, name, props) => {
                    const evaluationNames = {
                      good: "Good",
                      poor: "Poor",
                      nonconformance: "Non-conformance",
                      clientcomplaint: "Client Complaint",
                      compliant_count: "Compliant Count",
                      compliance_rate: "Compliance Rate"
                    };

                    if (chartType === "compliance") {
                      const payload = props.payload;
                      const total = payload.total || 1; // Avoid division by zero



                      // For other values like compliance_rate
                      return [`${value}${name === 'compliance_rate' ? '%' : ''}`, evaluationNames[name] || name];
                    } else {
                      // For project chart
                      return [`${value}`, evaluationNames[name] || name];
                    }
                  }}
                  labelFormatter={(value) => {
                    const item = chartData.find(
                      d => (chartType === "compliance" ? d.short_name : d.name) === value
                    );

                    if (item) {
                      if (chartType === "compliance") {
                        return `${item.name}\nTotal: ${item.total || 0} inspections`;
                      }
                      return item.name;
                    }
                    return value;
                  }}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '12px'
                  }}
                />

                {/* one stacked bar per contractor / project, split by evaluation */}
                <Bar dataKey="good" stackId="evaluation" fill="#10b981" shape={<Bar3D dark top="#34c494" side="#0b825a" />} />
                <Bar dataKey="poor" stackId="evaluation" fill="#ef4444" shape={<Bar3D dark top="#f16060" side="#a73030" />} />
                <Bar dataKey="nonconformance" stackId="evaluation" fill="#6b7280" shape={<Bar3D dark top="#81878f" side="#4b505a" />} />
                <Bar dataKey="clientcomplaint" stackId="evaluation" fill="#8b5cf6" shape={<Bar3D dark top="#9c74f7" side="#6140ac" />} />

              </BarChart>
            </ResponsiveContainer>
</div></div>

            {chartType === "compliance" && (
              <div className="mt-4 text-xs sm:text-sm text-gray-600 flex flex-wrap justify-center gap-x-4 gap-y-2">
                <div className="flex items-center whitespace-nowrap">
                  <div className="w-3 h-3 bg-gradient-to-b from-emerald-500 to-emerald-600 mr-2 shrink-0 rounded-sm"></div>
                  <span>Good</span>
                </div>
                <div className="flex items-center whitespace-nowrap">
                  <div className="w-3 h-3 bg-gradient-to-b from-red-500 to-red-600 mr-2 shrink-0 rounded-sm"></div>
                  <span>Poor</span>
                </div>
                <div className="flex items-center whitespace-nowrap">
                  <div className="w-3 h-3 bg-gradient-to-b from-gray-500 to-gray-600 mr-2 shrink-0 rounded-sm"></div>
                  <span>Non-Conformance</span>
                </div>
                <div className="flex items-center whitespace-nowrap">
                  <div className="w-3 h-3 bg-gradient-to-b from-violet-500 to-violet-600 mr-2 shrink-0 rounded-sm"></div>
                  <span>Client Complaint</span>
                </div>
              </div>
            )}
          </div>

          {/* Pie Chart */}
          <div className="bg-white rounded-xl shadow p-3 sm:p-6 border">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Evaluation Summary
            </h2>
            <Pie3D
              dark
              data={[
                { name: "Good", color: "#22c55e", side: "#188a42" },
                { name: "Poor", color: "#ef4444", side: "#a73030" },
                { name: "Non-conformance", color: "#6b7280", side: "#4b505a" },
                { name: "Client Complaint", color: "#8b5cf6", side: "#6140ac" },
              ].map((item) => ({ ...item, value: evaluationData.find((e) => e.name === item.name)?.value ?? 0 }))}
            />
          </div>

        </div>

        {/* NEW TOPIC CHART - Modified to show stacked bars by evaluation type */}
        {/* <div className="bg-white rounded-xl shadow p-3 sm:p-6 border">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Inspection Results by Category
          </h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={topicChartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              barGap={0}
              barCategoryGap="10%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="name"
                tick={{ fill: "#6b7280", fontSize: 10 }}
                angle={-45}
                textAnchor="end"
                height={110}
                interval={0}
              />
              <YAxis
  allowDecimals={false}
  tick={{ fill: "#6b7280" }}
  label={{ value: 'Number of Inspections', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle' } }}
/>
              <Tooltip
                formatter={(value, name) => {
                  const evaluationNames = {
                    good: "Good",
                    poor: "Poor",
                    nonconformance: "Non-conformance",
                    clientcomplaint: "Client Complaint"
                  };
                  return [`${value}`, evaluationNames[name] || name];
                }}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e5e7eb",
                }}
              />
              <Legend 
                verticalAlign="bottom"
                height={36}
                formatter={(value) => {
                  const evaluationNames = {
                    good: "Good",
                    poor: "Poor",
                    nonconformance: "Non-conformance",
                    clientcomplaint: "Client Complaint"
                  };
                  return <span className="text-gray-700 text-sm">{evaluationNames[value] || value}</span>;
                }}
              />
              <Bar dataKey="good" stackId="a" fill="#10b981" name="good" />
              <Bar dataKey="poor" stackId="a" fill="#ef4444" name="poor" />
              <Bar dataKey="nonconformance" stackId="a" fill="#6b7280" name="nonconformance" />
              <Bar dataKey="clientcomplaint" stackId="a" fill="#8b5cf6" name="clientcomplaint" />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 text-xs sm:text-sm text-gray-600 flex flex-wrap justify-center gap-x-4 gap-y-2">
            <div className="flex items-center whitespace-nowrap">
              <div className="w-3 h-3 bg-gradient-to-b from-emerald-500 to-emerald-600 mr-2 shrink-0 rounded-sm"></div>
              <span>Good</span>
            </div>
            <div className="flex items-center whitespace-nowrap">
              <div className="w-3 h-3 bg-gradient-to-b from-red-500 to-red-600 mr-2 shrink-0 rounded-sm"></div>
              <span>Poor</span>
            </div>
            <div className="flex items-center whitespace-nowrap">
              <div className="w-3 h-3 bg-gradient-to-b from-gray-500 to-gray-600 mr-2 shrink-0 rounded-sm"></div>
              <span>Non-Conformance</span>
            </div>
            <div className="flex items-center whitespace-nowrap">
              <div className="w-3 h-3 bg-gradient-to-b from-violet-500 to-violet-600 mr-2 shrink-0 rounded-sm"></div>
              <span>Client Complaint</span>
            </div>
          </div>
        </div> */}

        {/* Topic Chart */}
        <div className="bg-white rounded-xl shadow p-3 sm:p-6 border">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Inspection Results by Category
          </h2>
          {topicChartData.length > 0 ? (
            <>
              <div className="overflow-x-auto"><div style={{ minWidth: isMobile ? Math.max(320, topicChartData.length * 64) : "100%" }}>
<ResponsiveContainer width="100%" height={400}>
                <BarChart
                  data={topicChartData}
                  margin={{ top: 20, right: isMobile ? 10 : 30, left: isMobile ? 0 : 20, bottom: 60 }}
                  barSize={isMobile ? 22 : 30}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#6b7280", fontSize: 10 }}
                    angle={-45}
                    textAnchor="end"
                    height={110}
                    interval={0}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "#6b7280" }}
                  />
                  <Tooltip
                    formatter={(value, name) => {
                      const evaluationNames = {
                        good: "Good",
                        poor: "Poor",
                        nonconformance: "Non-conformance",
                        clientcomplaint: "Client Complaint"
                      };
                      return [`${value}`, evaluationNames[name] || name];
                    }}
                  />
                  {/* <Legend 
            verticalAlign="bottom"
            height={36}
            formatter={(value) => {
              const evaluationNames = {
                good: "Good",
                poor: "Poor",
                nonconformance: "Non-conformance",
                clientcomplaint: "Client Complaint"
              };
              return <span className="text-gray-700 text-sm">{evaluationNames[value] || value}</span>;
            }}
          /> */}
                  <Bar dataKey="good" stackId="a" fill="#10b981" name="good" shape={<Bar3D dark top="#34c494" side="#0b825a" />} />
                  <Bar dataKey="poor" stackId="a" fill="#ef4444" name="poor" shape={<Bar3D dark top="#f16060" side="#a73030" />} />
                  <Bar dataKey="nonconformance" stackId="a" fill="#6b7280" name="nonconformance" shape={<Bar3D dark top="#81878f" side="#4b505a" />} />
                  <Bar dataKey="clientcomplaint" stackId="a" fill="#8b5cf6" name="clientcomplaint" shape={<Bar3D dark top="#9c74f7" side="#6140ac" />} />
                </BarChart>
              </ResponsiveContainer>
</div></div>
              <div className="mt-4 text-xs sm:text-sm text-gray-600 flex flex-wrap justify-center gap-x-4 gap-y-2">
                <div className="flex items-center whitespace-nowrap">
                  <div className="w-3 h-3 bg-gradient-to-b from-emerald-500 to-emerald-600 mr-2 shrink-0 rounded-sm"></div>
                  <span>Good</span>
                </div>
                <div className="flex items-center whitespace-nowrap">
                  <div className="w-3 h-3 bg-gradient-to-b from-red-500 to-red-600 mr-2 shrink-0 rounded-sm"></div>
                  <span>Poor</span>
                </div>
                <div className="flex items-center whitespace-nowrap">
                  <div className="w-3 h-3 bg-gradient-to-b from-gray-500 to-gray-600 mr-2 shrink-0 rounded-sm"></div>
                  <span>Non-Conformance</span>
                </div>
                <div className="flex items-center whitespace-nowrap">
                  <div className="w-3 h-3 bg-gradient-to-b from-violet-500 to-violet-600 mr-2 shrink-0 rounded-sm"></div>
                  <span>Client Complaint</span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-center text-gray-500 py-10">No topic data available</p>
          )}
        </div>

        <SpComplianceChart
          rows={sp_sampling.filter((row) => (projectFilter === "all" || row.project_id === Number(projectFilter)) && inPeriod(row.date, start))}
          settings={sp_rating}
        />

        {/* Findings Summary Table */}
        <FindingsSummary data={findingsData} />

      </div>
    </AppLayout>
  );
};

export default Dashboard_Inspection;
