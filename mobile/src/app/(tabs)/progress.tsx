import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Share,
  StyleSheet,
  View,
} from 'react-native';

import { activitiesToCsv } from '@/activities/csv';
import { formatMinutes } from '@/activities/dateLabels';
import { computePersonalRecords } from '@/activities/achievements';
import { formatAveragePace, formatDistance } from '@/activities/format';
import { summarizeActivities } from '@/activities/stats';
import { useActivities } from '@/activities/useActivities';
import { getErrorMessage } from '@/api/errors';
import type { GoalRecord } from '@/api/types';
import { ActivityCard } from '@/components/ActivityCard';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { BarChart, type BarChartDatum } from '@/components/BarChart';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { GoalCard } from '@/components/GoalCard';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { computeGoalProgress } from '@/goals/progress';
import { useDeleteGoal, useGoals, useUpdateGoal } from '@/goals/useGoals';
import { useTheme } from '@/theme/useTheme';

function openGoalForm(goalId?: number): void {
  router.push({
    pathname: '/goal-form',
    params: goalId === undefined ? {} : { goalId: String(goalId) },
  });
}

function RecordStat({
  icon,
  label,
  value,
}: {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  value: string;
}) {
  const theme = useTheme();

  return (
    <View style={styles.recordStat}>
      <View
        style={[
          styles.recordIcon,
          { backgroundColor: theme.colors.primarySurface },
        ]}
      >
        <MaterialCommunityIcons
          color={theme.colors.primaryText}
          name={icon}
          size={16}
        />
      </View>
      <AppText style={{ fontWeight: '700' }} variant="subtitle">
        {value}
      </AppText>
      <AppText muted variant="caption">
        {label}
      </AppText>
    </View>
  );
}

function GoalActionChip({
  danger = false,
  icon,
  label,
  onPress,
}: {
  danger?: boolean;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const tint = danger ? theme.colors.danger : theme.colors.primaryText;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.goalChip,
        {
          backgroundColor: danger
            ? theme.colors.dangerSurface
            : theme.colors.primarySurface,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <MaterialCommunityIcons color={tint} name={icon} size={14} />
      <AppText style={{ color: tint, fontSize: 12, fontWeight: '700' }}>
        {label}
      </AppText>
    </Pressable>
  );
}

export default function ProgressScreen() {
  const theme = useTheme();
  const activitiesQuery = useActivities();
  const goalsQuery = useGoals();
  const updateGoalMutation = useUpdateGoal();
  const deleteGoalMutation = useDeleteGoal();
  const [now, setNow] = useState(() => new Date());
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
    }, []),
  );

  const activities = activitiesQuery.data;
  const summary = activities ? summarizeActivities(activities, now) : null;
  const records = activities ? computePersonalRecords(activities, now) : null;

  const goals = useMemo(
    () =>
      (goalsQuery.data ?? [])
        .slice()
        .sort((a, b) => Number(b.is_active) - Number(a.is_active) || b.id - a.id),
    [goalsQuery.data],
  );

  const chartData = useMemo<BarChartDatum[]>(() => {
    if (!summary) {
      return [];
    }

    return summary.days.map((day) => ({
      accessibilityLabel: day.weekdayLabel + ': ' + Math.round(day.durationSeconds / 60) + ' active minutes',
      highlighted: day.isToday,
      key: day.dayKey,
      label: day.weekdayLabel,
      value: Math.round(day.durationSeconds / 60),
    }));
  }, [summary]);

  const shareCsv = useCallback(async () => {
    if (!activities || activities.length === 0) {
      return;
    }

    try {
      await Share.share({ message: activitiesToCsv(activities) });
      setExportMessage('Activity history shared as CSV.');
    } catch {
      setExportMessage(null);
    }
  }, [activities]);

  return (
    <Screen>
      <ScreenHeader
        subtitle="Your activity history, records, and goals"
        title="Progress"
      />

      {activitiesQuery.isPending ? (
        <Card>
          <ActivityIndicator color={theme.colors.primary} />
        </Card>
      ) : activitiesQuery.isError ? (
        <ErrorState
          isRetrying={activitiesQuery.isFetching}
          message={getErrorMessage(activitiesQuery.error)}
          onRetry={() => void activitiesQuery.refetch()}
        />
      ) : activities && summary && records ? (
        <>
          <View style={styles.section}>
            <SectionHeader title="Personal records" />
            <Card>
              <View style={styles.recordRow}>
                <RecordStat
                  icon="trophy-outline"
                  label="Longest distance"
                  value={
                    records.longestDistance
                      ? formatDistance(records.longestDistance.distance_m)
                      : '—'
                  }
                />
                <View style={styles.recordDivider} />
                <RecordStat
                  icon="speedometer"
                  label="Fastest pace"
                  value={
                    records.fastestPace
                      ? formatAveragePace(
                          records.fastestPace.distance_m,
                          records.fastestPace.duration_seconds,
                        ) ?? '—'
                      : '—'
                  }
                />
                <View style={styles.recordDivider} />
                <RecordStat
                  icon="fire"
                  label="Best streak"
                  value={`${records.longestStreakDays}d`}
                />
              </View>
            </Card>
          </View>

          <View style={styles.section}>
            <SectionHeader
              caption="Active minutes from saved activities"
              title="Your goals"
            />
            {goalsQuery.isPending ? (
              <Card>
                <AppText muted>Loading your goals…</AppText>
              </Card>
            ) : goalsQuery.isError ? (
              <ErrorState
                isRetrying={goalsQuery.isFetching}
                message={getErrorMessage(goalsQuery.error)}
                onRetry={() => void goalsQuery.refetch()}
              />
            ) : goals.length === 0 ? (
              <Card>
                <EmptyState
                  actionTitle="Create a goal"
                  description="Set a daily or weekly active-minutes target for your walks and jogs."
                  icon="flag-checkered"
                  onAction={() => openGoalForm()}
                  title="No goals yet"
                />
              </Card>
            ) : (
              <>
                {goals.map((goal: GoalRecord) => (
                  <GoalCard
                    actions={
                      <View style={styles.goalActions}>
                        <GoalActionChip
                          icon={goal.is_active ? 'pause' : 'play'}
                          label={goal.is_active ? 'Pause' : 'Resume'}
                          onPress={() =>
                            updateGoalMutation.mutate({
                              id: goal.id,
                              payload: { is_active: !goal.is_active },
                            })
                          }
                        />
                        <GoalActionChip
                          icon="pencil-outline"
                          label="Edit"
                          onPress={() => openGoalForm(goal.id)}
                        />
                        <GoalActionChip
                          danger
                          icon="trash-can-outline"
                          label="Delete"
                          onPress={() => deleteGoalMutation.mutate(goal.id)}
                        />
                      </View>
                    }
                    goal={goal}
                    key={goal.id}
                    progress={computeGoalProgress(goal, activities, now)}
                  />
                ))}
                <AppButton
                  onPress={() => openGoalForm()}
                  title="Create a goal"
                  variant="secondary"
                />
              </>
            )}
          </View>

          {summary.lastSevenDays.count > 0 ? (
            <View style={styles.section}>
              <SectionHeader title="Active minutes per day" />
              <Card>
                <BarChart data={chartData} />
              </Card>
            </View>
          ) : (
            <Card tone="muted">
              <AppText muted>
                No activities in the last 7 days. Your earlier activities are
                listed below.
              </AppText>
            </Card>
          )}

          <View style={styles.section}>
            <SectionHeader title="Activity history" />
            {activities.length === 0 ? (
              <Card>
                <EmptyState
                  actionTitle="Record an activity"
                  description="Your saved walks and jogs will appear here."
                  icon="shoe-sneaker"
                  onAction={() => router.push('/(tabs)/record')}
                  title="No activities yet"
                />
              </Card>
            ) : (
              <>
                {activities.map((activity) => (
                  <ActivityCard activity={activity} key={activity.id} />
                ))}
                <AppButton
                  icon="file-export-outline"
                  onPress={() => void shareCsv()}
                  title={`Share CSV (${formatMinutes(summary.lastSevenDays.durationSeconds)} this week)`}
                  variant="secondary"
                />
                {exportMessage ? (
                  <AppText muted variant="caption">
                    {exportMessage}
                  </AppText>
                ) : null}
              </>
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  recordDivider: {
    alignSelf: 'stretch',
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
    marginVertical: 6,
    width: StyleSheet.hairlineWidth,
  },
  recordIcon: {
    alignItems: 'center',
    borderRadius: 16,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  recordRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  recordStat: {
    alignItems: 'center',
    flex: 1,
    gap: 3,
  },
  goalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  goalChip: {
    alignItems: 'center',
    borderRadius: 20,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
