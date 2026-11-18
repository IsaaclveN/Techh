<?php

namespace App\Services\Ml;

/** Least-squares trend over ordered values (needs at least two points). */
class LinearTrend
{
    /**
     * @param  array<int, float>  $observations  Values in chronological order.
     * @return array{slope: float, intercept: float}|null
     */
    public function fit(array $observations): ?array
    {
        $count = count($observations);

        if ($count < 2) {
            return null;
        }

        $sumX = ($count - 1) * $count / 2;
        $sumY = array_sum($observations);
        $sumXY = 0.0;
        $sumXX = 0.0;

        foreach ($observations as $x => $y) {
            $sumXY += $x * $y;
            $sumXX += $x * $x;
        }

        $denominator = $count * $sumXX - $sumX * $sumX;

        if ($denominator == 0.0) {
            return null;
        }

        $slope = ($count * $sumXY - $sumX * $sumY) / $denominator;
        $intercept = ($sumY - $slope * $sumX) / $count;

        return ['slope' => $slope, 'intercept' => $intercept];
    }
}
