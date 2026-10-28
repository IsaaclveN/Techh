export type GpsSample = {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  timestampMilliseconds: number;
};

export type GpsSignal = 'unavailable' | 'poor' | 'fair' | 'good';

export type GpsTracker = {
  distanceMeters: number;
  anchor: GpsSample | null;
  lastFixAtMilliseconds: number | null;
  lastAccuracyMeters: number | null;
  acceptedSamples: number;
};

export type GpsSampleResult = {
  tracker: GpsTracker;
  distanceAddedMeters: number;
  rejectionReason?: 'invalid' | 'poor_accuracy' | 'duplicate' | 'drift' | 'outlier';
};

export const GPS_FILTER_RULES = {
  maximumAccuracyMeters: 35,
  goodAccuracyMeters: 10,
  fairAccuracyMeters: 25,
  staleAfterMilliseconds: 15_000,
  minimumMovementMeters: 2,
  maximumMovementThresholdMeters: 20,
  movementAccuracyFactor: 0.5,
  maximumSpeedMetersPerSecond: 12,
} as const;

const EARTH_RADIUS_METERS = 6_371_000;

export function createGpsTracker(): GpsTracker {
  return {
    distanceMeters: 0,
    anchor: null,
    lastFixAtMilliseconds: null,
    lastAccuracyMeters: null,
    acceptedSamples: 0,
  };
}

export function resetGpsAnchor(tracker: GpsTracker): GpsTracker {
  return {
    ...tracker,
    anchor: null,
    lastFixAtMilliseconds: null,
    lastAccuracyMeters: null,
  };
}

export function getGpsSignal(
  tracker: GpsTracker,
  nowMilliseconds: number,
): GpsSignal {
  if (
    tracker.lastFixAtMilliseconds === null ||
    nowMilliseconds - tracker.lastFixAtMilliseconds >
      GPS_FILTER_RULES.staleAfterMilliseconds
  ) {
    return 'unavailable';
  }

  const accuracy = tracker.lastAccuracyMeters;

  if (accuracy === null || accuracy > GPS_FILTER_RULES.maximumAccuracyMeters) {
    return 'poor';
  }

  if (accuracy <= GPS_FILTER_RULES.goodAccuracyMeters) {
    return 'good';
  }

  if (accuracy <= GPS_FILTER_RULES.fairAccuracyMeters) {
    return 'fair';
  }

  return 'poor';
}

export function addGpsSample(
  tracker: GpsTracker,
  sample: GpsSample,
): GpsSampleResult {
  if (
    !Number.isFinite(sample.latitude) ||
    sample.latitude < -90 ||
    sample.latitude > 90 ||
    !Number.isFinite(sample.longitude) ||
    sample.longitude < -180 ||
    sample.longitude > 180 ||
    !Number.isFinite(sample.timestampMilliseconds) ||
    sample.accuracyMeters === null ||
    !Number.isFinite(sample.accuracyMeters) ||
    sample.accuracyMeters < 0
  ) {
    return { tracker, distanceAddedMeters: 0, rejectionReason: 'invalid' };
  }

  if (
    tracker.lastFixAtMilliseconds !== null &&
    sample.timestampMilliseconds <= tracker.lastFixAtMilliseconds
  ) {
    return { tracker, distanceAddedMeters: 0, rejectionReason: 'duplicate' };
  }

  const withLatestFix: GpsTracker = {
    ...tracker,
    lastFixAtMilliseconds: sample.timestampMilliseconds,
    lastAccuracyMeters: sample.accuracyMeters,
  };

  if (sample.accuracyMeters > GPS_FILTER_RULES.maximumAccuracyMeters) {
    return {
      tracker: withLatestFix,
      distanceAddedMeters: 0,
      rejectionReason: 'poor_accuracy',
    };
  }

  if (tracker.anchor === null) {
    return {
      tracker: {
        ...withLatestFix,
        anchor: sample,
        acceptedSamples: tracker.acceptedSamples + 1,
      },
      distanceAddedMeters: 0,
    };
  }

  const elapsedSeconds =
    (sample.timestampMilliseconds - tracker.anchor.timestampMilliseconds) / 1000;

  if (elapsedSeconds <= 0) {
    return { tracker: withLatestFix, distanceAddedMeters: 0, rejectionReason: 'duplicate' };
  }

  const segmentDistanceMeters = distanceBetweenMeters(tracker.anchor, sample);

  if (segmentDistanceMeters < 0.5) {
    return { tracker: withLatestFix, distanceAddedMeters: 0, rejectionReason: 'duplicate' };
  }

  const movementThresholdMeters = Math.max(
    GPS_FILTER_RULES.minimumMovementMeters,
    Math.min(
      GPS_FILTER_RULES.maximumMovementThresholdMeters,
      ((tracker.anchor.accuracyMeters ?? 0) + sample.accuracyMeters) *
        GPS_FILTER_RULES.movementAccuracyFactor,
    ),
  );

  if (segmentDistanceMeters < movementThresholdMeters) {
    return { tracker: withLatestFix, distanceAddedMeters: 0, rejectionReason: 'drift' };
  }

  if (
    segmentDistanceMeters / elapsedSeconds >
    GPS_FILTER_RULES.maximumSpeedMetersPerSecond
  ) {
    return { tracker: withLatestFix, distanceAddedMeters: 0, rejectionReason: 'outlier' };
  }

  return {
    tracker: {
      ...withLatestFix,
      distanceMeters: tracker.distanceMeters + segmentDistanceMeters,
      anchor: sample,
      acceptedSamples: tracker.acceptedSamples + 1,
    },
    distanceAddedMeters: segmentDistanceMeters,
  };
}

function distanceBetweenMeters(first: GpsSample, second: GpsSample): number {
  const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(second.latitude - first.latitude);
  const longitudeDelta = toRadians(second.longitude - first.longitude);
  const firstLatitude = toRadians(first.latitude);
  const secondLatitude = toRadians(second.latitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(firstLatitude) *
      Math.cos(secondLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;
  const boundedHaversine = Math.min(1, Math.max(0, haversine));

  return (
    2 *
    EARTH_RADIUS_METERS *
    Math.atan2(
      Math.sqrt(boundedHaversine),
      Math.sqrt(1 - boundedHaversine),
    )
  );
}
