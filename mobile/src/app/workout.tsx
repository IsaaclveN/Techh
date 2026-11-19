import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api, clampActivityWindow } from '@/api/client';
import { getErrorMessage } from '@/api/errors';
import type { ActivityResponse, ActivityType } from '@/api/types';
import { ROUTINES, routineTotalSeconds, type WorkoutRoutine } from '@/activities/workouts';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { InlineMessage } from '@/components/InlineMessage';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ExerciseDemo } from '@/components/ExerciseDemo';
import { SectionHeader } from '@/components/SectionHeader';
import { StatusPill } from '@/components/StatusPill';
import { useTheme } from '@/theme/useTheme';

type PlayerPhase = 'exercise' | 'rest' | 'done';

export default function WorkoutScreen() {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [routine, setRoutine] = useState<WorkoutRoutine | null>(null);
  const [position, setPosition] = useState<{ index: number; phase: PlayerPhase }>({ index: 0, phase: 'exercise' });
  const stepIndex = position.index;
  const phase = position.phase;
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSteps = routine?.steps.length ?? 0;
  const step = routine?.steps[stepIndex] ?? null;

  const advanceRef = useRef<() => void>(() => undefined);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startCountdown = useCallback(
    (seconds: number) => {
      clearTimer();
      setSecondsLeft(seconds);
      intervalRef.current = setInterval(() => {
        setSecondsLeft((current) => {
          if (current <= 1) {
            clearTimer();
            advanceRef.current();

            return 0;
          }

          return current - 1;
        });
      }, 1000);
    },
    [clearTimer],
  );

  const advance = useCallback(() => {
    setPosition((current) => {
      if (!routine || current.phase === 'done') {
        return current;
      }

      if (current.phase === 'exercise') {
        if (current.index >= routine.steps.length - 1) {
          return { index: current.index, phase: 'done' };
        }

        queueMicrotask(() => startCountdown(routine.restSeconds));

        return { index: current.index, phase: 'rest' };
      }

      const nextIndex = current.index + 1;
      queueMicrotask(() => startCountdown(routine.steps[nextIndex].seconds));

      return { index: nextIndex, phase: 'exercise' };
    });
  }, [routine, startCountdown]);

  useEffect(() => {
    advanceRef.current = advance;
  }, [advance]);

  // Pause/resume timer
  useEffect(() => {
    if (paused) {
      clearTimer();
    } else if (routine && phase !== 'done' && secondsLeft > 0 && !intervalRef.current) {
      startCountdown(secondsLeft);
    }
  }, [paused, routine, phase, secondsLeft, clearTimer, startCountdown]);

  useEffect(() => clearTimer, [clearTimer]);

  const beginRoutine = useCallback(
    (selected: WorkoutRoutine) => {
      setRoutine(selected);
      setPosition({ index: 0, phase: 'exercise' });
      setPaused(false);
      setError(null);
      setSaved(false);
      startCountdown(selected.steps[0].seconds);
    },
    [startCountdown],
  );

  const reset = useCallback(() => {
    clearTimer();
    setRoutine(null);
    setPosition({ index: 0, phase: 'exercise' });
    setPaused(false);
    setSaving(false);
    setError(null);
    setSaved(false);
  }, [clearTimer]);

  const saveWorkout = useCallback(async () => {
    if (!routine || saving) {
      return;
    }

    setSaving(true);
    setError(null);
    const now = new Date();
    const durationSeconds = routineTotalSeconds(routine);
    const startedAt = new Date(now.getTime() - durationSeconds * 1000);
    const timestamps = clampActivityWindow(
      startedAt.toISOString(),
      now.toISOString(),
      durationSeconds,
    );

    try {
      const response = await api.post<ActivityResponse>('/activities', {
        activity_type: 'walking' as ActivityType,
        distance_m: 0,
        duration_seconds: durationSeconds,
        ended_at: timestamps.ended_at,
        source: 'manual',
        started_at: timestamps.started_at,
      });

      if (response.status === 201) {
        setSaved(true);
        void queryClient.invalidateQueries({ queryKey: ['activities'] });
      }
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }, [queryClient, routine, saving]);

  const instruction = useMemo(() => {
    if (!routine || !step) {
      return '';
    }

    return phase === 'rest'
      ? `Rest and breathe. Next: ${routine.steps[stepIndex + 1]?.name ?? 'done'}.`
      : step.instruction;
  }, [phase, routine, step, stepIndex]);

  if (!routine) {
    return (
      <Screen>
        <ScreenHeader
          subtitle="Guided routines with automatic timers and rest."
          title="Workout library"
        />
        {ROUTINES.map((candidate) => (
          <Card key={candidate.id} style={styles.routineCard}>
            <View style={styles.routineRow}>
              <View style={[styles.routineIcon, { backgroundColor: theme.colors.primarySurface }]}>
                <MaterialCommunityIcons
                  color={theme.colors.primaryText}
                  name={candidate.icon as never}
                  size={22}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="subtitle">{candidate.title}</AppText>
                <AppText muted variant="caption">
                  {candidate.steps.length} exercises · ~
                  {Math.round(routineTotalSeconds(candidate) / 60)} min · {candidate.level}
                </AppText>
              </View>
              <StatusPill label={candidate.level} tone="neutral" />
            </View>
            <View style={styles.stepList}>
              {candidate.steps.map((stepName) => (
                <AppText key={stepName.name} muted variant="caption">
                  • {stepName.name} — {stepName.seconds}s
                </AppText>
              ))}
            </View>
            <AppButton
              icon="play"
              onPress={() => beginRoutine(candidate)}
              title="Start guided workout"
            />
          </Card>
        ))}
      </Screen>
    );
  }

  if (phase === 'done') {
    return (
      <Screen>
        <ScreenHeader subtitle={`${routine.title} complete`} title="Great work!" />
        {error ? <InlineMessage message={error} tone="error" /> : null}
        {saved ? <InlineMessage message="Workout saved to your activities." tone="info" /> : null}
        <Card style={styles.doneCard}>
          <View style={[styles.doneIcon, { backgroundColor: theme.colors.successSurface }]}>
            <MaterialCommunityIcons color={theme.colors.success} name="trophy" size={36} />
          </View>
          <AppText variant="title">{routine.title}</AppText>
          <AppText muted>
            {routine.steps.length} exercises · ~
            {Math.round(routineTotalSeconds(routine) / 60)} minutes
          </AppText>
          <AppButton
            disabled={saved}
            icon="content-save-outline"
            loading={saving}
            onPress={() => void saveWorkout()}
            title={saved ? 'Saved' : 'Save workout'}
          />
          <AppButton onPress={reset} title="Pick another routine" variant="secondary" />
          <AppButton onPress={() => router.back()} title="Back" variant="ghost" />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader subtitle={`${routine.title} · step ${stepIndex + 1} of ${totalSteps}`} title="Guided workout" />

      <Card style={styles.playerCard}>
        <StatusPill
          icon={phase === 'rest' ? 'pause' : 'play'}
          label={phase === 'rest' ? 'Rest' : 'Exercise'}
          tone={phase === 'rest' ? 'neutral' : 'success'}
        />
        <ExerciseDemo
          accentColor={theme.colors.accent}
          backgroundColor={theme.colors.surface}
          color={theme.colors.text}
          lineColor={theme.colors.muted}
          name={phase === 'rest' ? 'rest and breathe' : step?.name ?? ''}
        />
        <AppText
          style={[
            styles.countdown,
            { color: phase === 'rest' ? theme.colors.muted : theme.colors.primaryText },
          ]}
        >
          {`${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`}
        </AppText>
        {step && phase === 'exercise' ? (
          <AppText variant="title">{step.name}</AppText>
        ) : null}
        <AppText muted style={{ textAlign: 'center' }}>
          {instruction}
        </AppText>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: phase === 'rest' ? theme.colors.muted : theme.colors.accent,
                width: `${Math.round(((stepIndex + (phase === 'rest' ? 0.5 : 0)) / totalSteps) * 100)}%`,
              },
            ]}
          />
        </View>
        <AppText muted variant="caption">
          Step {stepIndex + 1} of {totalSteps}
        </AppText>
      </Card>

      <View style={styles.controls}>
        <View style={{ flex: 1 }}>
          <AppButton
            icon={paused ? 'play' : 'pause'}
            onPress={() => setPaused((current) => !current)}
            title={paused ? 'Resume' : 'Pause'}
            variant="secondary"
          />
        </View>
        <View style={{ flex: 1 }}>
          <AppButton
            icon="skip-next-outline"
            onPress={() => advanceRef.current()}
            title="Skip"
            variant="secondary"
          />
        </View>
        <View style={{ flex: 1 }}>
          <AppButton icon="close" onPress={reset} title="Quit" variant="danger" />
        </View>
      </View>

      <View style={styles.upcoming}>
        <SectionHeader title="Up next" />
        <Card>
          {routine.steps.slice(stepIndex + 1, stepIndex + 4).map((next, i) => (
            <View key={next.name} style={{ flexDirection: 'row', gap: 8, paddingVertical: 4 }}>
              <AppText muted variant="caption">
                {stepIndex + 2 + i}.
              </AppText>
              <AppText variant="caption">
                {next.name} — {next.seconds}s
              </AppText>
            </View>
          ))}
          {stepIndex + 1 >= totalSteps ? (
            <AppText muted variant="caption">
              Last exercise — finish strong!
            </AppText>
          ) : null}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: { flexDirection: 'row', gap: 8 },
  countdown: {
    fontSize: 64,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    includeFontPadding: false,
    lineHeight: 76,
    paddingVertical: 4,
    textAlign: 'center',
  },
  doneCard: { alignItems: 'center', gap: 12 },
  doneIcon: {
    alignItems: 'center',
    borderRadius: 36,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },
  playerCard: { alignItems: 'center', gap: 10 },
  progressFill: { borderRadius: 4, height: '100%' },
  progressTrack: {
    backgroundColor: 'rgba(148,163,184,0.25)',
    borderRadius: 4,
    height: 8,
    overflow: 'hidden',
    width: '100%',
  },
  routineCard: { gap: 10 },
  routineIcon: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  routineRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  stepList: { gap: 2 },
  upcoming: { gap: 8 },
});
