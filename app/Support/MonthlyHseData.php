<?php
namespace App\Support;

use App\Models\Incident;
use App\Models\IncidentType;
use App\Models\Inspection;
use App\Models\InspectionCategory;
use App\Models\Manhour;
use App\Models\MonthlyReport;
use Carbon\Carbon;

/** Year-to-date tables of the monthly HSE report: January up to the report month, one project and subcontractor. */
class MonthlyHseData
{
    public static function forReport(MonthlyReport $m, array $settings): array
    {
        $period = Carbon::parse($m->period.'-01');
        $from = $period->copy()->startOfYear();
        $to = $period->copy()->endOfMonth();
        $range = [$from->toDateString(), $to->copy()->endOfDay()->toDateTimeString()];
        $last = (int) $period->month;
        $months = collect(range(1, 12))->mapWithKeys(fn ($n) => [$n => strtoupper(Carbon::create($period->year, $n, 1)->format('M-y'))])->all();

        $scope = fn ($q) => $q->where('company_id', $m->company_id)->where('project_id', $m->project_id)->where('subcon_company_id', $m->subcon_company_id);
        $byMonth = fn ($rows, string $column) => $rows->groupBy(fn ($r) => (int) Carbon::parse($r->{$column})->month);

        $manhours = $byMonth($scope(Manhour::query())->whereBetween('work_date', $range)->get(), 'work_date');
        $incidents = $scope(Incident::query())->whereBetween('incident_date', $range)->get();
        $incidentMonths = $byMonth($incidents, 'incident_date');
        $inspections = $scope(Inspection::with(['topic', 'non_conformance', 'client_complaint']))
            ->whereBetween('inspection_date', $range)->where('status', '!=', 'rejected')->get();
        $inspectionMonths = $byMonth($inspections, 'inspection_date');

        // the report's incident table has no Near Misses column
        $types = IncidentType::orderBy('id')->get(['id', 'name'])->reject(fn ($t) => str_contains(strtolower($t->name), 'near miss'))->values();
        $categories = InspectionCategory::orderBy('sort_order')->get(['id', 'name']);
        $reports = $scope(MonthlyReport::query())->whereBetween('period', [$from->format('Y-m'), $period->format('Y-m')])->get()
            ->keyBy(fn ($r) => (int) substr($r->period, 5, 2));

        // 1. man-hours and cumulative LTIFR
        $mh = [];
        $cumHours = 0;
        $cumLti = 0;
        // 2 and 3. incidents by type, findings by inspection category
        $incidentRows = [];
        $findingRows = [];
        // 4. non-conformance and client complaint
        $caseRows = [];
        // 5, 6 and 7. SPGPNC, ranking and penalties
        $scoreRows = [];
        $penaltyRows = [];
        $cumPenalty = 0;

        for ($n = 1; $n <= $last; $n++) {
            $days = $manhours->get($n, collect());
            $hours = round($days->sum(fn ($d) => $d->worker_count * (float) $d->working_hours), 2);
            $lti = (int) $incidentMonths->get($n, collect())->sum('lti_worker_count');
            $cumHours += $hours;
            $cumLti += $lti;
            $mh[$n] = [
                'workers' => (int) $days->sum('worker_count'), 'manhours' => $hours, 'lti' => $lti,
                'cum_manhours' => $cumHours, 'cum_lti' => $cumLti,
                'ltifr' => $cumHours > 0 ? $cumLti * 1000000 / $cumHours : null,
            ];

            $incidentRows[$n] = $types->map(fn ($t) => $incidentMonths->get($n, collect())->where('incident_id', $t->id)->count())->all();

            $found = $inspectionMonths->get($n, collect());
            $findingRows[$n] = $categories->map(fn ($c) => $found->filter(fn ($i) => (int) $i->topic?->inspection_category_id === (int) $c->id)->count())->all();

            $case = function (string $evaluation, string $relation) use ($found) {
                $rows = $found->where('evaluation', $evaluation);

                return [$rows->count(), $rows->filter(fn ($i) => $i->{$relation}?->status === 'closed')->count()];
            };
            $caseRows[$n] = array_merge($case('nonconformance', 'non_conformance'), $case('clientcomplaint', 'client_complaint'));

            $r = $reports->get($n);
            $num = fn ($v) => $v === null ? null : (float) $v;
            $scoreRows[$n] = [
                'sp' => $num($r?->sp_score), 'g' => $num($r?->g_score), 'p' => $num($r?->p_score),
                'n' => $num($r?->n_score), 'c' => $num($r?->c_score), 'spgpnc' => $num($r?->spgpnc), 'rank' => $r?->rank,
            ];
        }

        // penalties follow the workbook: SP/G/P once per month when the monthly actual is below its
        // benchmark, N and C for every case in section 4; the cumulative column runs to December
        $on = (bool) $settings['penalties_on'];
        for ($n = 1; $n <= 12; $n++) {
            $once = function (string $key) use ($scoreRows, $settings, $on, $n) {
                $actual = $scoreRows[$n][$key] ?? null;
                if ($actual === null) return null;

                return $on && $actual < $settings[$key.'_benchmark'] ? (float) $settings[$key.'_penalty'] : 0.0;
            };
            $row = [
                'sp' => $once('sp'), 'g' => $once('g'), 'p' => $once('p'),
                'n' => $on ? ($caseRows[$n][0] ?? 0) * (float) $settings['nc_penalty'] : 0.0,
                'c' => $on ? ($caseRows[$n][2] ?? 0) * (float) $settings['cc_penalty'] : 0.0,
            ];
            $cumPenalty += array_sum($row);
            $penaltyRows[$n] = $row + ['cumulative' => $cumPenalty];
        }

        $columnSums = fn (array $rows, int $count) => array_map(fn ($i) => array_sum(array_column($rows, $i)), $count ? range(0, $count - 1) : []);
        $average = fn (string $key) => collect($scoreRows)->pluck($key)->filter(fn ($v) => $v !== null)->avg();
        $overallScores = [];
        foreach (['sp', 'g', 'p', 'n', 'c', 'spgpnc'] as $key) $overallScores[$key] = $average($key);
        $score = $overallScores['spgpnc'];
        $overallScores['rank'] = $score === null || !$settings['bspr_on'] ? null
            : ($score >= $settings['gold_min'] ? 'GOLD' : ($score >= $settings['silver_min'] ? 'SILVER' : 'BRONZE'));

        $data = [
            'months' => $months,
            'last' => $last,
            'manhours' => $mh,
            'types' => $types->map(fn ($t) => trim($t->name))->all(),
            'incidents' => $incidentRows,
            'incidentTotals' => $columnSums($incidentRows, $types->count()),
            'categories' => $categories->pluck('name')->all(),
            'findings' => $findingRows,
            'findingTotals' => $columnSums($findingRows, $categories->count()),
            'cases' => $caseRows,
            'caseTotals' => $columnSums($caseRows, 4),
            'scores' => $scoreRows,
            'overallScores' => $overallScores,
            'penalties' => $penaltyRows,
            'penaltyTotals' => array_combine(['sp', 'g', 'p', 'n', 'c'], array_map(fn ($k) => (float) array_sum(array_column($penaltyRows, $k)), ['sp', 'g', 'p', 'n', 'c'])),
        ];

        return $data + ['charts' => self::charts($data, $settings)];
    }

    private static function charts(array $d, array $settings): array
    {
        $labels = array_values(array_map(fn ($label) => ucfirst(strtolower($label)), $d['months']));
        // every chart shows January to December; months after the report month stay empty
        $series = fn (array $rows, $key) => array_map(fn ($n) => $rows[$n][$key] ?? null, range(1, 12));
        $percent = fn ($v) => round($v).'%';
        $rm = fn ($v) => 'RM'.number_format($v);
        $percentAxis = ['leftMax' => 100, 'leftFormat' => $percent];
        $withOverall = array_merge($labels, ['Overall']);

        $compliance = fn (string $key, string $name, string $title, string $color) => MonthlyReportCharts::combo(
            $withOverall,
            [['name' => $name.' Actual', 'color' => $color, 'values' => array_merge($series($d['scores'], $key), [$d['overallScores'][$key]])]],
            [['name' => $name.' Setting', 'color' => '#222936', 'values' => array_fill(0, 13, (float) $settings[$key.'_benchmark'])]],
            $percentAxis + ['title' => $title, 'width' => 540, 'height' => 215]
        );

        $closure = function (int $at, string $name, string $title, string $color) use ($d, $labels, $series, $percent) {
            $rates = array_map(fn ($n) => ($d['cases'][$n][$at] ?? 0) > 0 ? $d['cases'][$n][$at + 1] / $d['cases'][$n][$at] * 100 : (isset($d['cases'][$n]) ? 0 : null), range(1, 12));

            return MonthlyReportCharts::combo($labels, [
                ['name' => $name.' TOTAL', 'color' => $color, 'values' => $series($d['cases'], $at)],
                ['name' => $name.' CLOSED', 'color' => '#222936', 'values' => $series($d['cases'], $at + 1)],
            ], [
                ['name' => $name.' CLOSURE RATE (%)', 'color' => '#94a3b8', 'values' => $rates, 'right' => true, 'marker' => true, 'labels' => 'all', 'format' => $percent],
            ], ['title' => $title, 'rightMax' => 100, 'rightFormat' => $percent]);
        };

        $incidentColors = ['#dc2626', '#cbd5e1', '#fde047', '#eab308', '#222936', '#16a34a', '#64748b', '#a16207'];
        $typeBars = [];
        foreach ($d['types'] as $i => $name) $typeBars[] = ['name' => $name, 'color' => $incidentColors[$i % 8], 'values' => $series($d['incidents'], $i)];

        $penaltyColors = ['sp' => '#222936', 'g' => '#64748b', 'p' => '#cbd5e1', 'n' => '#eab308', 'c' => '#a16207'];
        $penaltyBars = [];
        foreach ($penaltyColors as $key => $color) $penaltyBars[] = ['name' => strtoupper($key), 'color' => $color, 'values' => $series($d['penalties'], $key)];

        $overall = fn (float $value) => array_fill(0, 13, $value);

        return [
            'manhours' => MonthlyReportCharts::combo($labels,
                [['name' => 'Manhours', 'color' => '#eab308', 'values' => $series($d['manhours'], 'manhours')]],
                [
                    ['name' => 'Accum. Manhours', 'color' => '#222936', 'values' => $series($d['manhours'], 'cum_manhours'), 'labels' => 'last'],
                    ['name' => 'LTIFR', 'color' => '#a16207', 'values' => $series($d['manhours'], 'ltifr'), 'right' => true, 'marker' => true, 'labels' => 'all', 'format' => fn ($v) => number_format($v, 2)],
                ],
                ['title' => 'MANHOURS & LTIFR', 'height' => 260, 'leftTitle' => 'MANHOURS', 'rightTitle' => 'LTIFR']),
            'incidents' => MonthlyReportCharts::combo($labels, $typeBars, [], ['title' => 'INCIDENT STATISTICS', 'stacked' => true]),
            'incidentShare' => MonthlyReportCharts::pie($d['types'], $d['incidentTotals'], $incidentColors, 'INCIDENT STATISTICS BREAKDOWN'),
            'findings' => MonthlyReportCharts::share($d['categories'], $d['findingTotals'], 'SAFETY INSPECTION ANALYSIS'),
            'nc' => $closure(0, 'NONCONFORMANCE', 'NONCONFORMANCE', '#eab308'),
            'cc' => $closure(2, 'CLIENT COMPLAINT', 'CLIENT COMPLAINT', '#eab308'),
            'sp' => $compliance('sp', 'SP', 'SAFETY PASSPORT COMPLIANCE', '#eab308'),
            'g' => $compliance('g', 'GOOD', 'GOOD COMPLIANCE', '#eab308'),
            'p' => $compliance('p', 'POOR', 'POOR COMPLIANCE', '#eab308'),
            'bspr' => MonthlyReportCharts::combo($withOverall,
                [['name' => 'SPGPNC Score', 'color' => '#222936', 'values' => array_merge($series($d['scores'], 'spgpnc'), [$d['overallScores']['spgpnc']])]],
                [
                    ['name' => 'GOLD benchmark', 'color' => '#eab308', 'values' => $overall((float) $settings['gold_min'])],
                    ['name' => 'SILVER benchmark', 'color' => '#94a3b8', 'values' => $overall((float) $settings['silver_min'])],
                    ['name' => 'BRONZE benchmark', 'color' => '#a16207', 'values' => $overall((float) $settings['silver_min'] - 1)],
                ],
                $percentAxis + ['title' => 'BEST SAFETY PRACTICES RANKING (BSPR)', 'height' => 260]),
            'penalties' => MonthlyReportCharts::combo($labels, $penaltyBars,
                [['name' => 'CUMULATIVE', 'color' => '#dc2626', 'values' => $series($d['penalties'], 'cumulative'), 'right' => true, 'labels' => 'last', 'format' => $rm]],
                ['title' => 'SPGPNC PENALTIES ENFORCEMENT', 'stacked' => true, 'height' => 250, 'leftFormat' => $rm, 'rightFormat' => $rm]),
            'penaltyShare' => MonthlyReportCharts::pie(['SP', 'G', 'P', 'N', 'C'], array_values($d['penaltyTotals']), array_values($penaltyColors), 'SPGPNC PENALTIES BREAKDOWN', 'RM', false),
        ];
    }
}
