<div class="category-chart">
    <h3>Inspection Category Breakdown</h3>
    <table aria-label="Inspection category breakdown">
        <tbody>
            @foreach($categoryTotals as $category => $count)
                @php($percentage = count($inspections) ? 100 * $count / count($inspections) : 0)
                <tr>
                    <th scope="row">{{ $category }}</th>
                    <td class="category-bar-cell">
                        @if($percentage > 0)
                            @php($barSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="16" viewBox="0 0 300 16">'.\App\Support\MonthlyReportCharts::bar3d(0, 5, max(2, min(100, $percentage) / 100 * 294), 10, '#eab308', 5).'</svg>')
                            <img style="display:block;width:100%" src="data:image/svg+xml;base64,{{ base64_encode($barSvg) }}" alt="">
                        @endif
                    </td>
                    <td class="category-value">{{ $count > 0 ? $share($count, count($inspections)) : '—' }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</div>
