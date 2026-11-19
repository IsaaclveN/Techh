import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import * as Sharing from 'expo-sharing';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AppState, Modal, Share, StyleSheet, View } from 'react-native';

import { api, clampActivityWindow } from '@/api/client';
import type { ActivityRecord, ActivityResponse, ActivityType } from '@/api/types';
import { getActivitySaveErrorMessage } from '@/activities/activityErrors';
import { requestForegroundLocationAccess } from '@/activities/locationAccess';
import {
  addGpsSample,
  createGpsTracker,
  getGpsSignal,
  resetGpsAnchor,
  type GpsSignal,
  type GpsTracker,
} from '@/activities/locationMetrics';
import {
  canFinishActivity,
  canSaveActivity,
  runExclusive,
  stopLocationSubscription,
} from '@/activities/recordingControls';
import {
  getElapsedSeconds,
  pauseRecordingClock,
  resumeRecordingClock,
  startRecordingClock,
  type RecordingClock,
} from '@/activities/recordingClock';
import {
  describePace,
  formatAverageSpeed,
  formatAveragePace,
  formatDistance,
  formatDuration,
} from '@/activities/format';
import {
  computeCelebration,
  computeLevelProgress,
  computeStreaks,
  type Celebration,
} from '@/activities/achievements';
import { buildActivityShareText } from '@/activities/share';
import { CelebrationCard } from '@/components/CelebrationCard';
import { ShareCard } from '@/components/ShareCard';
import { captureRef } from 'react-native-view-shot';
import { createAssetAsync, requestPermissionsAsync } from 'expo-media-library';
import { GradientCard } from '@/components/GradientCard';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { InlineMessage } from '@/components/InlineMessage';
import { Screen } from '@/components/Screen';
import { RouteMap } from '@/components/RouteMap';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SegmentedControl } from '@/components/SegmentedControl';
import { StatTile } from '@/components/StatTile';
import { StatusPill } from '@/components/StatusPill';
import { useTheme } from '@/theme/useTheme';

type RecorderState =
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'paused'
  | 'finished'
  | 'saving'
  | 'saved';

type FinishedActivity = {
  activity_type: ActivityType;
  started_at: string;
  ended_at: string;
  duration_seconds: number;
  distance_m: number;
  route?: { latitude: number; longitude: number }[];
};

function signalLabel(signal: GpsSignal, accuracyMeters: number | null): string {
  if (signal === 'unavailable') {
    return 'Waiting for a GPS fix';
  }

  const label =
    signal === 'good'
      ? 'Good GPS signal'
      : signal === 'fair'
        ? 'Fair GPS signal'
        : 'Poor GPS accuracy';

  return accuracyMeters === null
    ? label
    : `${label} · ±${Math.round(accuracyMeters)} m`;
}

export default function RecordScreen() {
  const queryClient = useQueryClient();
  const theme = useTheme();
  const [activityType, setActivityType] = useState<ActivityType>('walking');
  const [recorderState, setRecorderState] = useState<RecorderState>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [routePoints, setRoutePoints] = useState<{ latitude: number; longitude: number }[]>([]);
  const [gpsSignal, setGpsSignal] = useState<GpsSignal>('unavailable');
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [finishedActivity, setFinishedActivity] = useState<FinishedActivity | null>(null);
  const [savedActivity, setSavedActivity] = useState<ActivityRecord | null>(null);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);
  const recorderStateRef = useRef<RecorderState>('idle');
  const clockRef = useRef<RecordingClock | null>(null);
  const trackerRef = useRef<GpsTracker>(createGpsTracker());
  const routeRef = useRef<{ latitude: number; longitude: number }[]>([]);
  const shareCardRef = useRef<ComponentRef<typeof View>>(null);
  const startedAtRef = useRef<string | null>(null);
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const startLockRef = useRef(false);
  const saveLockRef = useRef(false);
  const pauseHandlerRef = useRef<(message?: string) => void>(() => undefined);
  const { requestedAt, type: requestedType } = useLocalSearchParams<{
    requestedAt?: string;
    type?: string;
  }>();

  const updateRecorderState = useCallback((nextState: RecorderState) => {
    recorderStateRef.current = nextState;
    setRecorderState(nextState);
  }, []);

  const stopLocationUpdates = useCallback(() => {
    stopLocationSubscription(locationSubscriptionRef);
  }, []);

  const pauseRecording = useCallback(
    (pauseMessage?: string) => {
      if (recorderStateRef.current !== 'recording' || clockRef.current === null) {
        return;
      }

      stopLocationUpdates();
      clockRef.current = pauseRecordingClock(clockRef.current, Date.now());
      trackerRef.current = resetGpsAnchor(trackerRef.current);
      setElapsedSeconds(getElapsedSeconds(clockRef.current, Date.now()));
      setAccuracyMeters(null);
      setGpsSignal('unavailable');
      setMessage(pauseMessage ?? null);
      updateRecorderState('paused');
    },
    [stopLocationUpdates, updateRecorderState],
  );

  const handleLocation = useCallback((location: Location.LocationObject) => {
    if (recorderStateRef.current !== 'recording') {
      return;
    }

    const result = addGpsSample(trackerRef.current, {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracyMeters: location.coords.accuracy,
      timestampMilliseconds: location.timestamp,
    });

    trackerRef.current = result.tracker;

    if (result.distanceAddedMeters > 0) {
      routeRef.current.push({ latitude: result.tracker.anchor!.latitude, longitude: result.tracker.anchor!.longitude });

      if (routeRef.current.length > 400) {
        routeRef.current = routeRef.current.filter((_, i) => i % 2 === 0);
      }

      setRoutePoints([...routeRef.current]);
    }
    setDistanceMeters(result.tracker.distanceMeters);
    setAccuracyMeters(result.tracker.lastAccuracyMeters);
    setGpsSignal(getGpsSignal(result.tracker, Date.now()));
  }, []);

  const startLocationUpdates = useCallback(async () => {
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 5,
        mayShowUserSettingsDialog: true,
        timeInterval: 3000,
      },
      handleLocation,
      (errorMessage) => {
        pauseHandlerRef.current(`Location updates stopped: ${errorMessage}`);
      },
    );

    if (recorderStateRef.current === 'recording') {
      locationSubscriptionRef.current = subscription;
    } else {
      subscription.remove();
    }
  }, [handleLocation]);

  useEffect(() => {
    pauseHandlerRef.current = pauseRecording;
  }, [pauseRecording]);

  useEffect(() => {
    if (
      (requestedType === 'walking' || requestedType === 'jogging') &&
      ['idle', 'saved'].includes(recorderStateRef.current)
    ) {
      setActivityType(requestedType);
    }
  }, [requestedType, requestedAt]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (recorderStateRef.current !== 'recording') {
        return;
      }

      if (clockRef.current) {
        setElapsedSeconds(getElapsedSeconds(clockRef.current, Date.now()));
      }

      setGpsSignal(getGpsSignal(trackerRef.current, Date.now()));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        pauseHandlerRef.current(
          'Recording paused when HealthSync left the foreground. Resume when ready.',
        );
      }
    });

    return () => subscription.remove();
  }, []);

  useEffect(
    () => () => {
      stopLocationUpdates();
    },
    [stopLocationUpdates],
  );

  async function requestForegroundLocation(): Promise<boolean> {
    const access = await requestForegroundLocationAccess({
      getPermissions: Location.getForegroundPermissionsAsync,
      requestPermissions: Location.requestForegroundPermissionsAsync,
      hasServicesEnabled: Location.hasServicesEnabledAsync,
    });

    if (!access.granted) {
      const messages = {
        denied: 'Location permission is needed to measure walking or jogging distance.',
        blocked: 'Location permission is disabled. Enable it for HealthSync in your device settings.',
        services_disabled: 'Location services are off. Turn them on and try again.',
        unavailable: 'Location is unavailable right now. Check your device settings and retry.',
      } as const;

      setMessage(messages[access.reason]);
      return false;
    }

    return true;
  }

  async function startActivity(): Promise<void> {
    if (
      startLockRef.current ||
      !['idle', 'saved'].includes(recorderStateRef.current)
    ) {
      return;
    }

    const previousState = recorderStateRef.current;
    const previousSavedActivity = savedActivity;
    startLockRef.current = true;
    updateRecorderState('requesting');
    setMessage(null);

    try {
      if (!(await requestForegroundLocation())) {
        updateRecorderState(previousState);
        return;
      }

      setSavedActivity(null);
      setCelebration(null);
      setFinishedActivity(null);
      trackerRef.current = createGpsTracker();
      setDistanceMeters(0);
      setRoutePoints([]);
      setElapsedSeconds(0);
      setAccuracyMeters(null);
      setGpsSignal('unavailable');
      startedAtRef.current = new Date().toISOString();
      clockRef.current = startRecordingClock(Date.now());
      updateRecorderState('recording');
      await startLocationUpdates();
    } catch {
      stopLocationUpdates();
      clockRef.current = null;
      startedAtRef.current = null;
      setSavedActivity(previousSavedActivity);
      updateRecorderState(previousState);
      setMessage('Unable to start GPS recording. Check location permission and services, then retry.');
    } finally {
      startLockRef.current = false;
    }
  }

  async function resumeActivity(): Promise<void> {
    if (recorderStateRef.current !== 'paused' || clockRef.current === null) {
      return;
    }

    updateRecorderState('requesting');
    setMessage(null);

    try {
      if (!(await requestForegroundLocation())) {
        updateRecorderState('paused');
        return;
      }

      clockRef.current = resumeRecordingClock(clockRef.current, Date.now());
      updateRecorderState('recording');
      await startLocationUpdates();
    } catch {
      if (clockRef.current.status === 'recording') {
        clockRef.current = pauseRecordingClock(clockRef.current, Date.now());
      }
      updateRecorderState('paused');
      setMessage('Unable to resume GPS updates. Check location permission and services, then retry.');
    }
  }

  function finishActivity(): void {
    if (
      !canFinishActivity(recorderStateRef.current) ||
      clockRef.current === null ||
      startedAtRef.current === null
    ) {
      return;
    }

    const endedAt = new Date();
    const duration = getElapsedSeconds(clockRef.current, endedAt.getTime());
    const distance = trackerRef.current.distanceMeters;

    if (duration < 1) {
      setMessage('Record for at least one second before finishing.');
      return;
    }

    if (distance < 1) {
      setMessage('Move a bit more, then try again.');
      return;
    }

    stopLocationUpdates();
    if (clockRef.current.status === 'recording') {
      clockRef.current = pauseRecordingClock(clockRef.current, endedAt.getTime());
    }

    setElapsedSeconds(duration);
    setFinishedActivity({
      activity_type: activityType,
      started_at: startedAtRef.current,
      ended_at: endedAt.toISOString(),
      duration_seconds: duration,
      distance_m: Math.round(distance * 100) / 100,
      route: routeRef.current.length >= 2 ? [...routeRef.current] : undefined,
    });
    setGpsSignal(getGpsSignal(trackerRef.current, endedAt.getTime()));
    setMessage(null);
    updateRecorderState('finished');
  }

  function discardActivity(): void {
    stopLocationUpdates();
    clockRef.current = null;
    trackerRef.current = createGpsTracker();
    routeRef.current = [];
    startedAtRef.current = null;
    setElapsedSeconds(0);
    setDistanceMeters(0);
    setRoutePoints([]);
    setAccuracyMeters(null);
    setGpsSignal('unavailable');
    setFinishedActivity(null);
    setSavedActivity(null);
    setCelebration(null);
    setMessage(null);
    updateRecorderState('idle');
  }

  function confirmCancel(): void {
    if (!['recording', 'paused', 'finished'].includes(recorderStateRef.current)) {
      return;
    }

    setDiscardDialogVisible(true);
  }

  async function shareResult(activity: ActivityRecord): Promise<void> {
    const uri = shareCardRef.current
      ? await captureRef(shareCardRef, { format: 'png', quality: 0.9 }).catch(() => null)
      : null;

    if (uri && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(uri, { dialogTitle: 'Share your result', mimeType: 'image/png', UTI: 'public.png' });
      return;
    }

    await Share.share({ message: buildActivityShareText(activity) });
  }

  async function saveActivity(): Promise<void> {
    if (
      !canSaveActivity(recorderStateRef.current) ||
      finishedActivity === null
    ) {
      return;
    }

    await runExclusive(saveLockRef, async () => {
      updateRecorderState('saving');
      setMessage(null);

      try {
        const timestamps = clampActivityWindow(
          finishedActivity.started_at,
          finishedActivity.ended_at,
          finishedActivity.duration_seconds,
        );
        const response = await api.post<ActivityResponse>('/activities', {
          ...finishedActivity,
          ...timestamps,
          source: 'gps',
        });

        if (response.status !== 201) {
          throw new Error('HealthSync did not confirm the activity save.');
        }

        const cachedActivities = queryClient.getQueryData<ActivityRecord[]>(['activities']);

        setCelebration(
          cachedActivities
            ? computeCelebration(cachedActivities, response.data.data)
            : null,
        );
        setSavedActivity(response.data.data);
        updateRecorderState('saved');
        void queryClient.invalidateQueries({ queryKey: ['activities'] });
      } catch (error) {
        setMessage(getActivitySaveErrorMessage(error));
        updateRecorderState('finished');
      }
    });
  }

  const isSessionVisible = !['idle', 'requesting'].includes(recorderState);
  const displayActivity = savedActivity ?? finishedActivity;
  const displayDuration = displayActivity?.duration_seconds ?? elapsedSeconds;
  const displayDistance = displayActivity?.distance_m ?? distanceMeters;
  const averagePace = formatAveragePace(displayDistance, displayDuration);
  const averageSpeed = formatAverageSpeed(displayDistance, displayDuration);
  const paceLabel = describePace(displayDistance, displayDuration);
  const signalText = signalLabel(gpsSignal, accuracyMeters);
  const canChooseType = ['idle', 'saved'].includes(recorderState);
  const shownType = displayActivity?.activity_type ?? activityType;
  const typeLabel = shownType === 'walking' ? 'walking' : 'jogging';
  const resultRoute = [savedActivity?.route, finishedActivity?.route].find(
    (route) => route !== undefined && route !== null && route.length >= 2,
  );
  const cachedActivities = queryClient.getQueryData<ActivityRecord[]>(['activities']) ?? [];
  const activitiesWithSaved = savedActivity
    ? [savedActivity, ...cachedActivities.filter((item) => item.id !== savedActivity.id)]
    : cachedActivities;
  const shareStreakDays = savedActivity ? computeStreaks(activitiesWithSaved).currentStreakDays : 0;
  const shareLevelTitle = savedActivity ? computeLevelProgress(activitiesWithSaved).title : undefined;
  const stateBadge = {
    recording: { label: 'Recording', tone: 'success', icon: 'record-circle' },
    paused: { label: 'Paused', tone: 'warning', icon: 'pause-circle' },
    finished: { label: 'Ready to save', tone: 'neutral', icon: 'flag-checkered' },
    saving: { label: 'Saving…', tone: 'neutral', icon: 'cloud-upload-outline' },
    saved: { label: 'Saved', tone: 'success', icon: 'check-circle' },
  } as const;
  const badge = stateBadge[recorderState as keyof typeof stateBadge];
  const signalTone =
    gpsSignal === 'good'
      ? 'success'
      : gpsSignal === 'fair'
        ? 'warning'
        : gpsSignal === 'poor'
          ? 'danger'
          : 'neutral';

  return (
    <Screen>
      <ScreenHeader
        subtitle="Track your walks and jogs."
        title="Record"
      />

      {message ? <InlineMessage message={message} /> : null}

      <SegmentedControl
        accessibilityLabel="Activity type"
        disabled={!canChooseType}
        onChange={setActivityType}
        options={[
          { value: 'walking', label: 'Walking', icon: 'walk' },
          { value: 'jogging', label: 'Jogging', icon: 'run' },
        ]}
        value={activityType}
      />

      {isSessionVisible ? (
        <GradientCard style={styles.metricsCard}>
          <View style={styles.pillRow}>
            {badge ? (
              <StatusPill icon={badge.icon} label={badge.label} tone={badge.tone} />
            ) : null}
            {recorderState === 'recording' || recorderState === 'paused' ? (
              <StatusPill
                icon={gpsSignal === 'unavailable' ? 'crosshairs-question' : 'crosshairs-gps'}
                label={signalText}
                tone={signalTone}
              />
            ) : null}
          </View>
          <View
            accessibilityLabel={`Duration ${formatDuration(displayDuration)}`}
            accessible
            style={styles.durationBlock}
          >
            <AppText style={{ color: theme.colors.onHeroMuted }} variant="label">
              {`Active time · ${typeLabel}`}
            </AppText>
            <AppText
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[styles.duration, { color: theme.colors.onHero }]}
            >
              {formatDuration(displayDuration)}
            </AppText>
            <AppText style={{ color: theme.colors.onHeroMuted }} variant="caption">
              Time moving, pauses not included
            </AppText>
          </View>
          <View style={styles.tileRow}>
            <StatTile
              hint="Total distance covered"
              icon="map-marker-distance"
              label="Distance"
              large
              onHero
              value={formatDistance(displayDistance)}
            />
            <StatTile
              hint={
                averagePace === null
                  ? 'Min per km · shows after ~30 m'
                  : `Min per km${averageSpeed ? ` · ${averageSpeed}` : ''}`
              }
              icon="speedometer"
              label="Avg pace"
              large
              onHero
              value={averagePace ?? '—'}
            />
          </View>
          {paceLabel && displayDistance >= 1 ? (
            <View style={[styles.summary, { backgroundColor: theme.colors.heroOverlay, borderRadius: theme.radii.md }]}>
              <AppText style={{ color: theme.colors.onHero, fontWeight: '700' }} variant="label">
                {paceLabel}
              </AppText>
              <AppText style={{ color: theme.colors.onHeroMuted }} variant="caption">
                {`You ${typeLabel === 'walking' ? 'walked' : 'jogged'} ${formatDistance(displayDistance)} in ${formatDuration(displayDuration)}. That is about ${averageSpeed} on average.`}
              </AppText>
            </View>
          ) : null}
        </GradientCard>
      ) : (
        <Card style={styles.readyCard}>
          <AppText variant="subtitle">Ready when you are</AppText>
          <AppText muted>
            Pick a mode and tap Start. GPS is only used while recording.
          </AppText>
        </Card>
      )}

      {recorderState === 'recording' || recorderState === 'paused' ? (
        <Card>
          <View style={{ gap: 2 }}>
            <AppText muted variant="caption">Live route</AppText>
            <AppText variant="subtitle">Your path so far</AppText>
          </View>
          {routePoints.length >= 2 ? (
            <RouteMap height={180} live points={routePoints} />
          ) : (
            <AppText muted variant="caption">
              Your route will appear here once you start moving.
            </AppText>
          )}
          <AppText muted variant="caption">
            Blue dot = your current position · Green dot = where you started
          </AppText>
        </Card>
      ) : null}

      {recorderState === 'idle' || recorderState === 'saved' ? (
        <AppButton
          icon="play"
          onPress={() => void startActivity()}
          size="lg"
          title={`Start ${activityType === 'walking' ? 'walking' : 'jogging'}`}
        />
      ) : null}

      {recorderState === 'requesting' ? (
        <AppButton disabled loading onPress={() => undefined} size="lg" title="Checking location…" />
      ) : null}

      {recorderState === 'recording' ? (
        <View style={styles.controls}>
          <View style={styles.controlRow}>
            <View style={styles.controlItem}>
              <AppButton
                icon="pause"
                onPress={() => pauseRecording()}
                size="lg"
                title="Pause"
                variant="secondary"
              />
            </View>
            <View style={styles.controlItem}>
              <AppButton icon="flag-checkered" onPress={finishActivity} size="lg" title="Finish" />
            </View>
          </View>
          <AppButton onPress={confirmCancel} title="Cancel" variant="danger" />
        </View>
      ) : null}

      {recorderState === 'paused' ? (
        <View style={styles.controls}>
          <View style={styles.controlRow}>
            <View style={styles.controlItem}>
              <AppButton
                icon="play"
                onPress={() => void resumeActivity()}
                size="lg"
                title="Resume"
              />
            </View>
            <View style={styles.controlItem}>
              <AppButton
                icon="flag-checkered"
                onPress={finishActivity}
                size="lg"
                title="Finish"
                variant="secondary"
              />
            </View>
          </View>
          <AppButton onPress={confirmCancel} title="Cancel" variant="danger" />
        </View>
      ) : null}

      {recorderState === 'finished' ? (
        <View style={styles.controls}>
          {resultRoute ? (
            <Card>
              <View style={{ gap: 2 }}>
                <AppText muted variant="caption">Summary</AppText>
                <AppText variant="subtitle">
                  {`${shownType === 'walking' ? 'Walking' : 'Jogging'} · ${formatDistance(displayDistance)} · ${formatDuration(displayDuration)}`}
                </AppText>
              </View>
              <RouteMap height={180} points={resultRoute} />
              <AppText muted variant="caption">
                Green dot = start · Red dot = finish · Line = your GPS route
              </AppText>
            </Card>
          ) : null}
          <AppText muted>Review your summary, then save it to your private history.</AppText>
          <AppButton
            icon="content-save-outline"
            onPress={() => void saveActivity()}
            size="lg"
            title="Save activity"
          />
          <AppButton onPress={confirmCancel} title="Discard" variant="danger" />
        </View>
      ) : null}

      {recorderState === 'saving' ? (
        <AppButton disabled loading onPress={() => undefined} size="lg" title="Saving activity…" />
      ) : null}

      {recorderState === 'saved' ? (
        <View style={styles.controls}>
          <View
            accessibilityRole="alert"
            style={[
              styles.savedBanner,
              {
                backgroundColor: theme.colors.successSurface,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            <AppText style={{ color: theme.colors.success, fontWeight: '700' }}>
              Activity saved to your private history.
            </AppText>
          </View>
          {celebration ? <CelebrationCard celebration={celebration} /> : null}
          {resultRoute ? (
            <Card>
              <View style={{ gap: 2 }}>
                <AppText muted variant="caption">Summary</AppText>
                <AppText variant="subtitle">
                  {`${shownType === 'walking' ? 'Walking' : 'Jogging'} · ${formatDistance(displayDistance)} · ${formatDuration(displayDuration)}`}
                </AppText>
              </View>
              <RouteMap height={180} points={resultRoute} />
              <AppText muted variant="caption">
                Green dot = start · Red dot = finish · Line = your GPS route
              </AppText>
            </Card>
          ) : null}
          {savedActivity ? (
            <AppText muted variant="caption">
              Drink ~{Math.ceil(Math.max(1, Math.round(savedActivity.duration_seconds / 60)) / 30) * 500} ml
              of water over the next hour.
            </AppText>
          ) : null}
          {savedActivity ? (
            <AppButton
              icon="share-variant-outline"
              onPress={() => void shareResult(savedActivity)}
              size="lg"
              title="Share your result"
            />
          ) : null}
          <View style={styles.controlRow}>
            {savedActivity ? (
              <View style={styles.controlItem}>
                <AppButton
                  icon="download-outline"
                  onPress={() => {
                    void (async () => {
                      if (!shareCardRef.current) {
                        return;
                      }
                      const uri = await captureRef(shareCardRef, { format: 'png', quality: 0.9 }).catch(() => null);
                      if (!uri) {
                        setMessage('Could not capture the card image.');
                        return;
                      }
                      const permission = await requestPermissionsAsync();
                      if (!permission.granted) {
                        setMessage('Allow photo access to save the card image.');
                        return;
                      }
                      await createAssetAsync(uri)
                        .then(() => setMessage('Card saved to your gallery.'))
                        .catch(() => setMessage('Save failed — try again.'));
                    })();
                  }}
                  title="Save image"
                  variant="secondary"
                />
              </View>
            ) : null}
            <View style={styles.controlItem}>
              <AppButton
                icon="refresh"
                onPress={discardActivity}
                title="Record another"
                variant="secondary"
              />
            </View>
          </View>
          {savedActivity ? (
            <View style={{ left: -9999, position: 'absolute', top: 0 }}>
              <ShareCard
                ref={shareCardRef}
                activity={savedActivity}
                levelTitle={shareLevelTitle}
                streakDays={shareStreakDays}
              />
            </View>
          ) : null}
          <AppButton
            icon="chart-line"
            onPress={() => router.push('/(tabs)/progress')}
            title="View progress"
            variant="ghost"
          />
        </View>
      ) : null}

      <AppText muted variant="caption">
        GPS runs while this screen stays open. Saved routes and stats stay
        private to your account.
      </AppText>

      <Modal
        animationType="fade"
        onRequestClose={() => setDiscardDialogVisible(false)}
        transparent
        visible={discardDialogVisible}
      >
        <View
          style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}
        >
          <Card style={styles.modalCard}>
            <View
              style={[
                styles.modalIcon,
                { backgroundColor: theme.colors.dangerSurface },
              ]}
            >
              <MaterialCommunityIcons
                color={theme.colors.danger}
                name="delete-alert-outline"
                size={26}
              />
            </View>
            <View style={{ gap: 6 }}>
              <AppText variant="subtitle">Discard this activity?</AppText>
              <AppText muted>
                Your time, distance, and route won&rsquo;t be saved.
              </AppText>
            </View>
            <View style={styles.modalActions}>
              <View style={{ flex: 1 }}>
                <AppButton
                  onPress={() => setDiscardDialogVisible(false)}
                  title="Keep recording"
                  variant="secondary"
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  onPress={() => {
                    setDiscardDialogVisible(false);
                    discardActivity();
                  }}
                  title="Discard"
                  variant="danger"
                />
              </View>
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metricsCard: {
    gap: 16,
    padding: 20,
  },
  readyCard: {
    gap: 6,
    padding: 20,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  durationBlock: {
    alignItems: 'center',
    gap: 4,
  },
  duration: {
    fontSize: 44,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    lineHeight: 52,
  },
  summary: {
    gap: 4,
    padding: 12,
  },
  tileRow: {
    flexDirection: 'row',
    gap: 10,
  },
  controls: {
    gap: 12,
  },
  controlRow: {
    flexDirection: 'row',
    gap: 12,
  },
  controlItem: {
    flex: 1,
  },
  savedBanner: {
    padding: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalBackdrop: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    gap: 12,
    maxWidth: 340,
    width: '100%',
  },
  modalIcon: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
