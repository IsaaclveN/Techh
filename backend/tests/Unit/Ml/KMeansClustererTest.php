<?php

namespace Tests\Unit\Ml;

use App\Services\Ml\KMeansClusterer;
use App\Services\Ml\LinearTrend;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

class KMeansClustererTest extends TestCase
{
    #[Test]
    public function it_separates_clearly_grouped_points(): void
    {
        $points = [
            [10.0, 10.0], [12.0, 11.0], [11.0, 9.0],
            [90.0, 90.0], [88.0, 91.0], [92.0, 89.0],
        ];

        $result = (new KMeansClusterer)->cluster($points, 2);

        $this->assertCount(2, $result['clusters']);
        $this->assertSame(3, $result['clusters'][0]['count']);
        $this->assertSame(3, $result['clusters'][1]['count']);
        $this->assertGreaterThan(0.5, $result['silhouette']);

        $centroids = array_column(
            array_column($result['clusters'], 'centroid'),
            0,
        );
        sort($centroids);

        $this->assertEqualsWithDelta(11.0, $centroids[0], 1.5);
        $this->assertEqualsWithDelta(90.0, $centroids[1], 1.5);
    }

    #[Test]
    public function it_is_deterministic_for_the_same_input(): void
    {
        $points = [
            [5.0, 40.0], [7.0, 42.0], [60.0, 6.0],
            [58.0, 5.0], [30.0, 30.0], [32.0, 28.0],
        ];
        $clusterer = new KMeansClusterer;

        $first = $clusterer->cluster($points, 3);
        $second = $clusterer->cluster($points, 3);

        $this->assertSame($first, $second);
    }

    #[Test]
    public function it_clamps_k_to_the_number_of_points_and_keeps_silhouette_bounded(): void
    {
        $points = [[1.0, 2.0], [3.0, 4.0]];

        $result = (new KMeansClusterer)->cluster($points, 10);

        $this->assertGreaterThanOrEqual(1, count($result['clusters']));
        $this->assertLessThanOrEqual(2, count($result['clusters']));
        $this->assertGreaterThanOrEqual(-1.0, $result['silhouette']);
        $this->assertLessThanOrEqual(1.0, $result['silhouette']);
    }

    #[Test]
    public function linear_trend_reports_positive_and_negative_slopes(): void
    {
        $trend = new LinearTrend;

        $rising = $trend->fit([10.0, 20.0, 30.0, 40.0]);
        $this->assertNotNull($rising);
        $this->assertEqualsWithDelta(10.0, $rising['slope'], 0.001);

        $falling = $trend->fit([40.0, 30.0, 20.0, 10.0]);
        $this->assertNotNull($falling);
        $this->assertEqualsWithDelta(-10.0, $falling['slope'], 0.001);

        $this->assertNull($trend->fit([15.0]));
    }
}
