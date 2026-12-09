<?php
namespace App\Support;

/**
 * Local SVG charts for the monthly report, styled after the HSE monthly report workbook:
 * no remote chart service or client-side JavaScript in PDFs.
 */
class MonthlyReportCharts
{
    private static function text($x, $y, $text, string $anchor = 'start', float $size = 9, string $color = '#1e293b', bool $bold = false, string $extra = ''): string
    {
        return '<text x="'.round($x, 2).'" y="'.round($y, 2).'" text-anchor="'.$anchor.'" font-family="DejaVu Sans" font-size="'.$size.'"'.($bold ? ' font-weight="bold"' : '').' fill="'.$color.'" '.$extra.'>'.htmlspecialchars((string) $text, ENT_QUOTES | ENT_XML1, 'UTF-8').'</text>';
    }

    private static function rect($x, $y, $w, $h, string $fill, string $extra = ''): string
    {
        return '<rect x="'.round($x, 2).'" y="'.round($y, 2).'" width="'.round($w, 2).'" height="'.round($h, 2).'" fill="'.$fill.'" '.$extra.'/>';
    }

    private static function line($x1, $y1, $x2, $y2, string $color, float $width = 1): string
    {
        return '<line x1="'.round($x1, 2).'" y1="'.round($y1, 2).'" x2="'.round($x2, 2).'" y2="'.round($y2, 2).'" stroke="'.$color.'" stroke-width="'.$width.'"/>';
    }

    /**
     * A bar drawn as a box: the front face, a lighter top and a darker right side going back by $depth.
     * Plain polygons, so DomPDF draws it the same as a browser.
     */
    public static function bar3d($x, $y, $w, $h, string $color, float $depth): string
    {
        $points = fn (array $corners) => implode(' ', array_map(fn ($c) => round($c[0], 2).','.round($c[1], 2), $corners));
        $d = $depth;

        return '<polygon points="'.$points([[$x, $y], [$x + $d, $y - $d], [$x + $w + $d, $y - $d], [$x + $w, $y]]).'" fill="'.self::lighter($color).'"/>'
            .'<polygon points="'.$points([[$x + $w, $y], [$x + $w + $d, $y - $d], [$x + $w + $d, $y + $h - $d], [$x + $w, $y + $h]]).'" fill="'.self::darker($color).'"/>'
            .self::rect($x, $y, $w, $h, $color);
    }

    private static function lighter(string $hex): string
    {
        return sprintf('#%02x%02x%02x', ...array_map(fn ($c) => (int) (hexdec($c) + (255 - hexdec($c)) * .4), str_split(substr($hex, 1), 2)));
    }

    /** Rounded grey box with the centred chart title. */
    private static function wrap(string $body, int $width, int $height, string $title, bool $boxedTitle = false): string
    {
        $frame = '<rect x="1" y="1" width="'.($width - 2).'" height="'.($height - 2).'" rx="10" ry="10" fill="white" stroke="#cbd5e1" stroke-width="1"/>';
        $head = $boxedTitle
            ? self::rect($width / 2 - 125, 7, 250, 18, '#000000').self::text($width / 2, 20, $title, 'middle', 11, '#ffffff', true)
            : self::text($width / 2, 20, $title, 'middle', 11, '#1e293b', true);

        return 'data:image/svg+xml;base64,'.base64_encode('<svg xmlns="http://www.w3.org/2000/svg" width="'.$width.'" height="'.$height.'" viewBox="0 0 '.$width.' '.$height.'">'.$frame.$head.$body.'</svg>');
    }

    /** Centred legend, wrapped onto as many rows as needed. @param array $items [[name, color, isLine]] */
    private static function legend(array $items, int $width, int $bottom): string
    {
        $rows = [[]];
        $used = 0;
        foreach ($items as $item) {
            $w = 34 + strlen($item[0]) * 5.2 + preg_match_all('/[A-Z]/', $item[0]) * 1;
            if ($used + $w > $width - 20 && $used > 0) {
                $rows[] = [];
                $used = 0;
            }
            $rows[count($rows) - 1][] = $item + [3 => $w];
            $used += $w;
        }
        $out = '';
        foreach ($rows as $r => $row) {
            $x = ($width - array_sum(array_column($row, 3))) / 2;
            $y = $bottom - (count($rows) - 1 - $r) * 12;
            foreach ($row as $item) {
                $out .= $item[2] ? self::line($x, $y - 3, $x + 14, $y - 3, $item[1], 2) : self::rect($x + 6, $y - 6, 6, 6, $item[1]);
                $out .= self::text($x + 18, $y, $item[0], 'start', 8);
                $x += $item[3];
            }
        }

        return $out;
    }

    /** Axis maximum and step with round numbers, five intervals or fewer. */
    private static function scale(float $max): array
    {
        if ($max <= 0) return [5, 1];
        $raw = $max / 5;
        $base = 10 ** floor(log10($raw));
        foreach ([1, 2, 2.5, 5, 10] as $m) {
            if ($raw <= $m * $base) break;
        }
        $step = $m * $base;

        return [ceil($max / $step * 1.05) * $step, $step];
    }

    /**
     * Columns (grouped or stacked) with optional lines on the left or a secondary right axis.
     *
     * @param  array  $bars   [['name', 'color', 'values']]
     * @param  array  $lines  [['name', 'color', 'values', 'right' => bool, 'marker' => bool, 'labels' => 'all'|'last'|null, 'format' => callable]]
     * @param  array  $o      title, width, height, stacked, leftMax, leftFormat, rightMax, rightFormat, leftTitle, rightTitle, boxedTitle
     */
    public static function combo(array $labels, array $bars, array $lines, array $o): string
    {
        $width = $o['width'] ?? 720;
        $height = $o['height'] ?? 230;
        $stacked = $o['stacked'] ?? false;
        $n = max(1, count($labels));
        $left = [0];
        $right = [0];
        if ($stacked) {
            foreach (array_keys($labels) as $i) $left[] = array_sum(array_map(fn ($b) => $b['values'][$i] ?? 0, $bars));
        } else {
            foreach ($bars as $b) $left = array_merge($left, array_filter($b['values'], fn ($v) => $v !== null));
        }
        $hasRight = false;
        foreach ($lines as $l) {
            $values = array_filter($l['values'], fn ($v) => $v !== null);
            if ($l['right'] ?? false) {
                $hasRight = true;
                $right = array_merge($right, $values);
            } else {
                $left = array_merge($left, $values);
            }
        }
        $axis = function (?float $fixed, array $values) {
            return $fixed !== null ? [$fixed, $fixed / 5] : self::scale((float) max($values));
        };
        [$leftMax, $leftStep] = $axis($o['leftMax'] ?? null, $left);
        [$rightMax, $rightStep] = $axis($o['rightMax'] ?? null, $right);
        $leftFormat = $o['leftFormat'] ?? fn ($v) => number_format($v, floor($v) == $v ? 0 : 1);
        $rightFormat = $o['rightFormat'] ?? fn ($v) => number_format($v);

        $x0 = isset($o['leftTitle']) ? 58 : 46;
        $x1 = $width - ($hasRight ? (isset($o['rightTitle']) ? 58 : 48) : 14);
        $top = 40;
        $base = $height - 54;
        $yl = fn ($v) => $base - min($v, $leftMax) / $leftMax * ($base - $top);
        $yr = fn ($v) => $base - min($v, $rightMax) / $rightMax * ($base - $top);
        $slot = ($x1 - $x0) / $n;
        $xOf = fn ($i) => $x0 + ($i + .5) * $slot;

        $svg = '';
        for ($v = 0; $v <= $leftMax + 1e-9; $v += $leftStep) {
            $svg .= self::line($x0, $yl($v), $x1, $yl($v), '#cbd5e1').self::text($x0 - 5, $yl($v) + 3, $leftFormat($v), 'end', 8);
        }
        if ($hasRight) {
            for ($v = 0; $v <= $rightMax + 1e-9; $v += $rightStep) $svg .= self::text($x1 + 5, $yr($v) + 3, $rightFormat($v), 'start', 8);
        }
        $mid = ($top + $base) / 2;
        if (isset($o['leftTitle'])) $svg .= self::text(13, $mid, $o['leftTitle'], 'middle', 8.5, '#1e293b', true, 'transform="rotate(-90 13 '.$mid.')"');
        if (isset($o['rightTitle'])) {
            $rx = $width - 11;
            $svg .= self::text($rx, $mid, $o['rightTitle'], 'middle', 8.5, '#1e293b', true, 'transform="rotate(-90 '.$rx.' '.$mid.')"');
        }

        $count = $stacked ? 1 : max(1, count($bars));
        $barWidth = min($stacked ? 22 : 18, $slot * .7 / $count);
        $depth = min(5, $barWidth * .35);
        $faceWidth = max(1, $barWidth - ($stacked ? $depth : max(1, $depth)));
        foreach ($labels as $i => $label) {
            $svg .= self::text($xOf($i), $base + 13, $label, 'middle', $slot < 40 ? 7 : 8);
            $stackTop = $base;
            foreach (array_values($bars) as $k => $b) {
                $v = $b['values'][$i] ?? null;
                if ($v === null || $v <= 0) continue;
                $h = $base - $yl($v);
                if ($stacked) {
                    $stackTop -= $h;
                    $svg .= self::bar3d($xOf($i) - $barWidth / 2, $stackTop, $faceWidth, $h, $b['color'], $depth);
                } else {
                    $svg .= self::bar3d($xOf($i) - $count * $barWidth / 2 + $k * $barWidth, $base - $h, $faceWidth, $h, $b['color'], $depth);
                }
            }
        }

        foreach ($lines as $l) {
            $y = ($l['right'] ?? false) ? $yr : $yl;
            $format = $l['format'] ?? fn ($v) => number_format($v);
            $points = [];
            foreach (array_keys($labels) as $i) {
                if (($l['values'][$i] ?? null) !== null) $points[] = [$xOf($i), $y($l['values'][$i]), $l['values'][$i]];
            }
            foreach ($points as $k => [$px, $py, $v]) {
                if ($k > 0) $svg .= self::line($points[$k - 1][0], $points[$k - 1][1], $px, $py, $l['color'], 1.8);
                if ($l['marker'] ?? false) $svg .= '<circle cx="'.round($px, 2).'" cy="'.round($py, 2).'" r="2.5" fill="'.$l['color'].'"/>';
                $show = $l['labels'] ?? null;
                if ($show === 'all' || ($show === 'last' && $k === count($points) - 1)) $svg .= self::text($px, $py - 6, $format($v), 'middle', 7.5, '#404040');
            }
        }

        $items = array_merge(
            array_map(fn ($b) => [$b['name'], $b['color'], false], $bars),
            array_map(fn ($l) => [$l['name'], $l['color'], true], $lines)
        );

        return self::wrap($svg.self::legend($items, $width, $height - 10), $width, $height, $o['title'], $o['boxedTitle'] ?? false);
    }

    private static function darker(string $hex): string
    {
        return sprintf('#%02x%02x%02x', ...array_map(fn ($c) => (int) (hexdec($c) * .65), str_split(substr($hex, 1), 2)));
    }

    /** Tilted pie with a side wall; slices are polygons because the SVG arc is drawn wrongly above 180 degrees. */
    public static function pie(array $labels, array $values, array $colors, string $title, string $prefix = '', bool $legendRight = true): string
    {
        $width = 720;
        $height = 250;
        $labels = array_values($labels);
        $values = array_values($values);
        $total = array_sum($values);
        $cx = $legendRight ? 282 : 360;
        $cy = 125;
        $rx = $legendRight ? 118 : 150;
        $ry = 72;
        $depth = 20;
        $svg = '';
        $items = array_map(fn ($name, $i) => [$name, $colors[$i % count($colors)], false], $labels, array_keys($labels));
        if ($legendRight) {
            foreach ($items as $i => [$name, $color]) {
                $y = 70 + $i * 19;
                $svg .= self::rect(565, $y - 6, 6, 6, $color).self::text(576, $y, $name, 'start', 8.5);
            }
        } else {
            $svg .= self::legend($items, $width, $height - 10);
        }
        if ($total <= 0) {
            return self::wrap($svg.self::text($cx, $cy, 'No data recorded', 'middle', 10), $width, $height, $title);
        }

        $point = fn ($t, $dy = 0) => round($cx + $rx * cos($t), 2).','.round($cy + $ry * sin($t) + $dy, 2);
        $slices = [];
        $angle = -M_PI / 2;
        foreach ($values as $i => $v) {
            if ($v <= 0) continue;
            $next = $angle + 2 * M_PI * $v / $total;
            $slices[] = [$i, $v, $angle, $next];
            $angle = $next;
        }

        // side wall: only the front half (0..180 degrees) is visible
        foreach ($slices as [$i, , $from, $to]) {
            foreach ([0, 2 * M_PI] as $turn) {
                $a = max($from, $turn);
                $b = min($to, $turn + M_PI);
                if ($b <= $a) continue;
                $steps = max(2, (int) ceil(($b - $a) / (M_PI / 60)));
                $upper = $lower = [];
                for ($k = 0; $k <= $steps; $k++) {
                    $t = $a + ($b - $a) * $k / $steps;
                    $upper[] = $point($t);
                    $lower[] = $point($t, $depth);
                }
                $svg .= '<polygon points="'.implode(' ', array_merge($upper, array_reverse($lower))).'" fill="'.self::darker($colors[$i % count($colors)]).'"/>';
            }
        }

        $marks = [1 => [], -1 => []];
        foreach ($slices as [$i, $v, $from, $to]) {
            $steps = max(2, (int) ceil(($to - $from) / (M_PI / 60)));
            $pts = $v == $total ? [] : [$cx.','.$cy];
            for ($k = 0; $k <= $steps; $k++) $pts[] = $point($from + ($to - $from) * $k / $steps);
            $svg .= '<polygon points="'.implode(' ', $pts).'" fill="'.$colors[$i % count($colors)].'"/>';
            $m = ($from + $to) / 2;
            $marks[cos($m) >= 0 ? 1 : -1][] = [$m, $labels[$i].', '.$prefix.number_format($v).', '.round($v / $total * 100).'%'];
        }

        foreach ($marks as $side => $list) {
            usort($list, fn ($a, $b) => sin($a[0]) <=> sin($b[0]));
            $previous = 22;
            foreach ($list as [$m, $label]) {
                $y = max($previous + 12, $cy + ($ry + 22) * sin($m));
                $previous = $y;
                $x = $cx + $side * ($rx + 18);
                $svg .= self::line($cx + $rx * cos($m), $cy + $ry * sin($m), $x - $side * 3, $y - 3, '#cbd5e1', .7)
                    .self::text($x, $y, $label, $side > 0 ? 'start' : 'end', 8.5, '#404040');
            }
        }

        return self::wrap($svg, $width, $height, $title);
    }

    /** Horizontal bars of each label's percentage share; the first label is at the bottom, as in Excel. */
    public static function share(array $labels, array $values, string $title): string
    {
        $width = 720;
        $labels = array_reverse(array_values($labels));
        $values = array_reverse(array_values($values));
        $height = 60 + count($labels) * 18;
        $total = array_sum($values);
        $shares = array_map(fn ($v) => $total > 0 ? $v / $total * 100 : 0, $values);
        $step = max($shares ?: [0]) > 20 ? 5 : 2;
        $max = max($step * 5, (floor(max($shares ?: [0]) / $step) + 1) * $step);
        $x = fn ($p) => 180 + $p / $max * 515;
        $svg = '';
        for ($p = 0; $p <= $max; $p += $step) {
            $svg .= self::line($x($p), 32, $x($p), $height - 22, '#cbd5e1').self::text($x($p), $height - 10, $p.'%', 'middle', 8);
        }
        foreach ($labels as $i => $label) {
            $y = 34 + $i * 18;
            $svg .= self::text(174, $y + 10, $label, 'end', 8.5);
            if ($shares[$i] > 0) $svg .= self::bar3d(180, $y + 4, $x($shares[$i]) - 180, 10, '#eab308', 4);
        }

        return self::wrap($svg, $width, $height, $title);
    }
}
