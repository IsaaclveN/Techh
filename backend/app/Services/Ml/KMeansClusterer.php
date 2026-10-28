<?php

namespace App\Services\Ml;

use InvalidArgumentException;

/**
 * Deterministic k-means clusterer used for activity-pattern analysis.
 *
 * Features are min-max normalized per dimension before clustering so that
 * duration and hour-of-day are weighted comparably. Initialization uses
 * farthest-point seeding from the dataset mean, which is deterministic —
 * the same input always produces the same clusters. Results include the
 * mean silhouette score as an internal evaluation metric.
 */
class KMeansClusterer
{
    private const int MAX_ITERATIONS = 100;

    /**
     * @param  array<int, array<int, float>>  $points
     * @return array{
     *     clusters: array<int, array{centroid: array<int, float>, count: int, indices: array<int, int>}>,
     *     silhouette: float
     * }
     */
    public function cluster(array $points, int $k): array
    {
        if ($k < 1) {
            throw new InvalidArgumentException('k must be at least 1.');
        }

        $count = count($points);
        $k = min($k, $count);

        if ($k === 0) {
            return ['clusters' => [], 'silhouette' => 0.0];
        }

        [$normalized, $mins, $ranges] = $this->normalize($points);
        $centroids = $this->initializeCentroids($normalized, $k);
        $assignments = array_fill(0, $count, 0);

        for ($iteration = 0; $iteration < self::MAX_ITERATIONS; $iteration++) {
            $changed = false;

            foreach ($normalized as $index => $point) {
                $nearest = $this->nearestCentroid($point, $centroids);

                if ($nearest !== $assignments[$index]) {
                    $assignments[$index] = $nearest;
                    $changed = true;
                }
            }

            $centroids = $this->recomputeCentroids($normalized, $assignments, $k, $centroids);

            if (! $changed) {
                break;
            }
        }

        $clusters = [];

        foreach ($centroids as $clusterIndex => $centroid) {
            $indices = array_keys(array_filter(
                $assignments,
                static fn (int $assignment): bool => $assignment === $clusterIndex,
            ));

            if (count($indices) === 0) {
                continue;
            }

            $clusters[] = [
                'centroid' => $this->denormalize($centroid, $mins, $ranges),
                'count' => count($indices),
                'indices' => $indices,
            ];
        }

        usort($clusters, static fn (array $a, array $b): int => $b['count'] <=> $a['count']);

        return [
            'clusters' => $clusters,
            'silhouette' => $this->meanSilhouette($normalized, $assignments),
        ];
    }

    /**
     * @param  array<int, array<int, float>>  $points
     * @return array{0: array<int, array<int, float>>, 1: array<int, float>, 2: array<int, float>}
     */
    private function normalize(array $points): array
    {
        $dimensions = count($points[0]);
        $mins = array_fill(0, $dimensions, PHP_FLOAT_MAX);
        $maxs = array_fill(0, $dimensions, -PHP_FLOAT_MAX);

        foreach ($points as $point) {
            foreach ($point as $dimension => $value) {
                $mins[$dimension] = min($mins[$dimension], $value);
                $maxs[$dimension] = max($maxs[$dimension], $value);
            }
        }

        $ranges = [];

        foreach ($maxs as $dimension => $max) {
            $ranges[$dimension] = max($max - $mins[$dimension], 1e-9);
        }

        $normalized = array_map(
            static fn (array $point): array => array_map(
                static fn (float $value, int $dimension): float => ($value - $mins[$dimension]) / $ranges[$dimension],
                $point,
                array_keys($point),
            ),
            $points,
        );

        return [$normalized, $mins, $ranges];
    }

    /**
     * @param  array<int, float>  $centroid
     * @param  array<int, float>  $mins
     * @param  array<int, float>  $ranges
     * @return array<int, float>
     */
    private function denormalize(array $centroid, array $mins, array $ranges): array
    {
        return array_map(
            static fn (float $value, int $dimension): float => $value * $ranges[$dimension] + $mins[$dimension],
            $centroid,
            array_keys($centroid),
        );
    }

    /**
     * Farthest-point seeding: start from the point farthest from the dataset
     * mean, then repeatedly pick the point farthest from all chosen centroids.
     *
     * @param  array<int, array<int, float>>  $points
     * @return array<int, array<int, float>>
     */
    private function initializeCentroids(array $points, int $k): array
    {
        $dimensions = count($points[0]);
        $mean = array_fill(0, $dimensions, 0.0);

        foreach ($points as $point) {
            foreach ($point as $dimension => $value) {
                $mean[$dimension] += $value / count($points);
            }
        }

        $centroids = [$this->farthestFrom($points, [$mean])];

        while (count($centroids) < $k) {
            $centroids[] = $this->farthestFrom($points, $centroids);
        }

        return $centroids;
    }

    /**
     * @param  array<int, array<int, float>>  $points
     * @param  array<int, array<int, float>>  $anchors
     * @return array<int, float>
     */
    private function farthestFrom(array $points, array $anchors): array
    {
        $farthest = $points[0];
        $farthestDistance = -1.0;

        foreach ($points as $point) {
            $distance = min(array_map(
                fn (array $anchor): float => $this->distance($point, $anchor),
                $anchors,
            ));

            if ($distance > $farthestDistance) {
                $farthestDistance = $distance;
                $farthest = $point;
            }
        }

        return $farthest;
    }

    /**
     * @param  array<int, array<int, float>>  $points
     * @param  array<int, int>  $assignments
     * @param  array<int, array<int, float>>  $previousCentroids
     * @return array<int, array<int, float>>
     */
    private function recomputeCentroids(array $points, array $assignments, int $k, array $previousCentroids): array
    {
        $dimensions = count($points[0]);
        $centroids = [];

        for ($clusterIndex = 0; $clusterIndex < $k; $clusterIndex++) {
            $sum = array_fill(0, $dimensions, 0.0);
            $count = 0;

            foreach ($points as $index => $point) {
                if ($assignments[$index] !== $clusterIndex) {
                    continue;
                }

                $count++;

                foreach ($point as $dimension => $value) {
                    $sum[$dimension] += $value;
                }
            }

            $centroids[] = $count === 0
                ? $previousCentroids[$clusterIndex]
                : array_map(static fn (float $total): float => $total / $count, $sum);
        }

        return $centroids;
    }

    /**
     * @param  array<int, float>  $point
     * @param  array<int, array<int, float>>  $centroids
     */
    private function nearestCentroid(array $point, array $centroids): int
    {
        $nearest = 0;
        $nearestDistance = PHP_FLOAT_MAX;

        foreach ($centroids as $index => $centroid) {
            $distance = $this->distance($point, $centroid);

            if ($distance < $nearestDistance) {
                $nearestDistance = $distance;
                $nearest = $index;
            }
        }

        return $nearest;
    }

    /**
     * Mean silhouette coefficient across all clustered points. Values near 1
     * indicate well-separated clusters; values near or below 0 indicate weak
     * structure. Reported for transparency — it is an internal evaluation
     * signal, not a user-facing accuracy claim.
     *
     * @param  array<int, array<int, float>>  $points
     * @param  array<int, int>  $assignments
     */
    private function meanSilhouette(array $points, array $assignments): float
    {
        $clusterIndices = array_values(array_unique($assignments));

        if (count($clusterIndices) < 2) {
            return 0.0;
        }

        $total = 0.0;
        $evaluated = 0;

        foreach ($points as $index => $point) {
            $ownCluster = $assignments[$index];
            $ownMembers = array_filter(
                $points,
                static fn (array $candidate, int $candidateIndex): bool => $assignments[$candidateIndex] === $ownCluster && $candidateIndex !== $index,
                ARRAY_FILTER_USE_BOTH,
            );

            $cohesion = count($ownMembers) === 0 ? 0.0 : array_sum(array_map(
                fn (array $other): float => $this->distance($point, $other),
                $ownMembers,
            )) / count($ownMembers);

            $separation = PHP_FLOAT_MAX;

            foreach ($clusterIndices as $otherCluster) {
                if ($otherCluster === $ownCluster) {
                    continue;
                }

                $otherMembers = array_filter(
                    $points,
                    static fn (array $candidate, int $candidateIndex): bool => $assignments[$candidateIndex] === $otherCluster,
                    ARRAY_FILTER_USE_BOTH,
                );

                $meanDistance = array_sum(array_map(
                    fn (array $other): float => $this->distance($point, $other),
                    $otherMembers,
                )) / count($otherMembers);

                $separation = min($separation, $meanDistance);
            }

            $denominator = max($cohesion, $separation);

            if ($denominator > 0) {
                $total += ($separation - $cohesion) / $denominator;
                $evaluated++;
            }
        }

        return $evaluated === 0 ? 0.0 : $total / $evaluated;
    }

    /**
     * @param  array<int, float>  $first
     * @param  array<int, float>  $second
     */
    private function distance(array $first, array $second): float
    {
        $sum = 0.0;

        foreach ($first as $dimension => $value) {
            $sum += ($value - $second[$dimension]) ** 2;
        }

        return sqrt($sum);
    }
}
