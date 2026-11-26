import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import { getErrorMessage } from '@/api/errors';
import type {
  HealthRecordPayload,
  HealthRecordResponse,
  HealthRecordsResponse,
  ProfileResponse,
} from '@/api/types';
import { computeLevelProgress, computeStreaks } from '@/activities/achievements';
import { computeDailyTasks, computeWeeklyTasks, taskBonusXp, type Task } from '@/activities/tasks';
import { buildWaterPayload, DAILY_WATER_TARGET_ML, totalWaterTodayMl } from '@/health/hydration';
import { syncWorkoutReminder } from '@/notifications/reminders';
import { formatMinutes } from '@/activities/dateLabels';
import { formatDistance } from '@/activities/format';
import {
  getProgressFraction,
  getWeeklyReferenceMinutes,
  summarizeActivities,
} from '@/activities/stats';
import { useActivities } from '@/activities/useActivities';
import { useAuth } from '@/auth/AuthProvider';
import { ActivityCard } from '@/components/ActivityCard';
import { AssistantBubble } from '@/components/AssistantBubble';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { GoalCard } from '@/components/GoalCard';
import { SkeletonCard } from '@/components/Skeleton';
import { HomeHero } from '@/components/HomeHero';
import { WeatherCard } from '@/components/WeatherCard';
import { ProgressRing } from '@/components/ProgressRing';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { TextField } from '@/components/TextField';
import { computeGoalProgress } from '@/goals/progress';
import { useGoals } from '@/goals/useGoals';
import { useRecommendations } from '@/recommendations/useRecommendations';
import { useTheme } from '@/theme/useTheme';

function getGreeting(hour: number): string {
  if (hour < 12) {
    return 'Good morning';
  }

  return hour < 18 ? 'Good afternoon' : 'Good evening';
}

function openRecorder(type: 'walking' | 'jogging'): void {
  router.push({
    pathname: '/(tabs)/record',
    params: { type, requestedAt: String(Date.now()) },
  });
}

function openGoalForm(goalId?: number): void {
  router.push({
    pathname: '/goal-form',
    params: goalId === undefined ? {} : { goalId: String(goalId) },
  });
}

function TaskRow({ isLast, task }: { isLast: boolean; task: Task }) {
  const theme = useTheme();
  const fraction = Math.min(1, task.target === 0 ? 0 : task.current / task.target);

  return (
    <View
      accessibilityLabel={`${task.title}: ${task.current} of ${task.target} ${task.unit}${task.complete ? ', complete' : ''}`}
      style={[
        styles.taskRow,
        !isLast && { borderBottomColor: theme.colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}
    >
      <MaterialCommunityIcons
        color={task.complete ? theme.colors.success : theme.colors.muted}
        name={task.complete ? 'check-circle' : 'checkbox-blank-circle-outline'}
        size={18}
      />
      <View style={styles.taskBody}>
        <View style={styles.taskHeader}>
          <AppText
            style={{ flex: 1, fontWeight: task.complete ? '700' : '600' }}
            variant="label"
          >
            {task.title}
          </AppText>
          <AppText muted variant="caption">
            {task.current} / {task.target} {task.unit}
          </AppText>
        </View>
        <View style={[styles.taskTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
          <View
            style={[
              styles.taskFill,
              {
                backgroundColor: task.complete ? theme.colors.success : theme.colors.primaryText,
                width: `${Math.max(2, Math.round(fraction * 100))}%`,
              },
            ]}
          />
        </View>
        <AppText style={{ color: task.complete ? theme.colors.success : theme.colors.muted }} variant="caption">
          {task.complete ? `+${task.xpReward} XP earned` : `+${task.xpReward} XP`}
        </AppText>
      </View>
    </View>
  );
}

function TodayStat({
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
    <View accessibilityLabel={`${label}: ${value}`} accessible style={styles.todayStat}>
      <View
        style={[
          styles.todayIcon,
          { backgroundColor: theme.colors.primarySurface },
        ]}
      >
        <MaterialCommunityIcons color={theme.colors.primaryText} name={icon} size={18} />
      </View>
      <AppText
        adjustsFontSizeToFit
        numberOfLines={1}
        style={{ fontWeight: '700' }}
        variant="subtitle"
      >
        {value}
      </AppText>
      <AppText muted variant="caption">
        {label}
      </AppText>
    </View>
  );
}

export default function HomeScreen() {
  const { token, user } = useAuth();
  const theme = useTheme();
  const [now, setNow] = useState(() => new Date());
  const firstName = user?.name.trim().split(/\s+/)[0];
  const activitiesQuery = useActivities();
  const goalsQuery = useGoals();
  const queryClient = useQueryClient();
  const recordsQuery = useQuery({
    queryKey: ['healthRecords'],
    queryFn: async () => (await api.get<HealthRecordsResponse>('/health-records')).data.data,
    enabled: token !== null,
  });
  const waterMutation = useMutation({
    mutationFn: async (payload: HealthRecordPayload) =>
      (await api.post<HealthRecordResponse>('/health-records', payload)).data.data,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['healthRecords'] }),
  });
  const recommendationsQuery = useRecommendations();
  const [checkinWeight, setCheckinWeight] = useState('');
  const [checkinError, setCheckinError] = useState<string | null>(null);
  const checkinMutation = useMutation({
    mutationFn: async (weightKg: number) =>
      (await api.post('/check-in', { weight_kg: weightKg })).data.data,
    onSuccess: () => {
      setCheckinError(null);
      setCheckinWeight('');
      void queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      void queryClient.invalidateQueries({ queryKey: ['mobileProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['healthRecords'] });
    },
    onError: (error) => setCheckinError(getErrorMessage(error)),
  });
  const profileQuery = useQuery({
    queryKey: ['mobileProfile'],
    queryFn: async () => {
      const response = await api.get<ProfileResponse>('/mobile/profile');

      return response.data.data;
    },
    enabled: token !== null,
  });

  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
    }, []),
  );

  const activities = activitiesQuery.data;

  useEffect(() => {
    if (!activities) {
      return;
    }

    const today = new Date().toDateString();
    const hasActivityToday = activities.some(
      (activity) => new Date(activity.started_at).toDateString() === today,
    );

    void syncWorkoutReminder(hasActivityToday).catch(() => undefined);
  }, [activities]);



  const summary = activities ? summarizeActivities(activities, now) : null;
  const hasAnyActivity = (activities?.length ?? 0) > 0;
  const currentLevel = activities ? computeLevelProgress(activities, now).level : 1;
  const recentActivities = activities?.slice(0, 3) ?? [];
  const activeGoals = goalsQuery.data?.filter((goal) => goal.is_active) ?? [];
  const featuredGoals = activeGoals.slice(0, 2);
  const weeklyMinutes = summary
    ? Math.round(summary.lastSevenDays.durationSeconds / 60)
    : 0;
  const referenceMinutes = profileQuery.data
    ? getWeeklyReferenceMinutes(profileQuery.data.is_minor === true)
    : null;
  const isMinor = profileQuery.data?.is_minor === true;

  function refresh() {
    void activitiesQuery.refetch();
    void profileQuery.refetch();
    void goalsQuery.refetch();
    void recommendationsQuery.refetch();
  }

  return (
    <View style={{ flex: 1 }}>
    <Screen autoScroll onRefresh={refresh} refreshing={activitiesQuery.isRefetching}>
      <HomeHero
        level={
          activities
            ? computeLevelProgress(
                activities,
                now,
                taskBonusXp([
                  ...computeDailyTasks(activities ?? [], recordsQuery.data ?? [], now),
                  ...computeWeeklyTasks(activities ?? [], now),
                ]),
              )
            : null
        }
        streakDays={activities ? computeStreaks(activities, now).currentStreakDays : 0}
        subtitle={`${getGreeting(now.getHours())} · ${now.toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        })}`}
        title={firstName ? `Hello, ${firstName}` : 'Hello'}
      />

      <WeatherCard />

      <View style={styles.actions}>
        <View style={styles.actionItem}>
          <AppButton
            icon="walk"
            onPress={() => openRecorder('walking')}
            title="Walk"
          />
        </View>
        <View style={styles.actionItem}>
          <AppButton
            icon="run"
            onPress={() => openRecorder('jogging')}
            title="Jog"
            variant="secondary"
          />
        </View>
      </View>
      <AppButton
        icon="arm-flex-outline"
        onPress={() => router.push('/workout')}
        title="Guided workout"
        variant="ghost"
      />


      {activitiesQuery.isPending ? (
        <SkeletonCard label="Loading your saved activities" lines={3} />
      ) : activitiesQuery.isError ? (
        <ErrorState
          isRetrying={activitiesQuery.isFetching}
          message={getErrorMessage(activitiesQuery.error)}
          onRetry={() => void activitiesQuery.refetch()}
        />
      ) : summary ? (
        hasAnyActivity ? (
        <>
          <View style={styles.section}>
            <SectionHeader title="Today" />
            <Card style={styles.todayCard}>
              <View style={styles.todayRow}>
                <TodayStat
                  icon="check-circle-outline"
                  label="Activities"
                  value={String(summary.today.count)}
                />
                <View style={[styles.todayDivider, { backgroundColor: theme.colors.border }]} />
                <TodayStat
                  icon="map-marker-distance"
                  label="Distance"
                  value={formatDistance(summary.today.distanceMeters)}
                />
                <View style={[styles.todayDivider, { backgroundColor: theme.colors.border }]} />
                <TodayStat
                  icon="timer-outline"
                  label="Active time"
                  value={formatMinutes(summary.today.durationSeconds)}
                />
              </View>
            </Card>
          </View>

          <View style={styles.section}>
            <SectionHeader title="Hydration" />
            <Card style={styles.todayCard}>
              {(() => {
                const todayMl = totalWaterTodayMl(recordsQuery.data ?? [], now);
                const fraction = Math.min(1, todayMl / DAILY_WATER_TARGET_ML);
                const cupsDrunk = Math.floor(todayMl / 250);
                const cupsTarget = DAILY_WATER_TARGET_ML / 250;

                return (
                  <View style={{ gap: 10 }}>
                    <View style={styles.hydrateRow}>
                      <View style={[styles.todayIcon, { backgroundColor: theme.colors.primarySurface }]}>
                        <MaterialCommunityIcons color={theme.colors.primaryText} name="cup-water" size={18} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText style={{ fontWeight: '700' }} variant="subtitle">
                          {cupsDrunk} / {cupsTarget} cups
                        </AppText>
                        <AppText muted variant="caption">
                          {todayMl >= DAILY_WATER_TARGET_ML
                            ? `Target reached — ${todayMl} ml, nice one`
                            : `${todayMl} of ${DAILY_WATER_TARGET_ML} ml — keep it going`}
                        </AppText>
                      </View>
                    </View>
                    <View
                      accessibilityLabel={`${Math.round(fraction * 100)}% of the daily water target`}
                      accessibilityRole="progressbar"
                      style={[styles.waterTrack, { backgroundColor: theme.colors.surfaceMuted }]}
                    >
                      <View
                        style={[
                          styles.waterFill,
                          { backgroundColor: theme.colors.accent, width: `${Math.max(2, Math.round(fraction * 100))}%` },
                        ]}
                      />
                    </View>
                    <AppButton
                      disabled={waterMutation.isPending}
                      icon="cup-outline"
                      loading={waterMutation.isPending}
                      onPress={() =>
                        waterMutation.mutate(
                          buildWaterPayload(
                            250,
                            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
                          ),
                        )
                      }
                      title="1 cup"
                      variant="secondary"
                    />
                  </View>
                );
              })()}
            </Card>
            <AppButton
              icon="food-apple-outline"
              onPress={() => router.push({ pathname: '/meal-log' } as never)}
              title="Log a meal"
              variant="ghost"
            />
          </View>

          <View style={styles.section}>
            <SectionHeader
              caption={`Scaled to your level (Lv ${currentLevel}) · complete to earn bonus XP`}
              title="Daily tasks"
            />
            <Card style={styles.tasksCard}>
              {computeDailyTasks(activities ?? [], recordsQuery.data ?? [], now, currentLevel).map((dailyTask, index) => (
                <TaskRow
                  isLast={index === 3}
                  key={dailyTask.id}
                  task={dailyTask}
                />
              ))}
            </Card>
            <SectionHeader
              caption="Resets every Monday"
              title="Weekly tasks"
            />
            <Card style={styles.tasksCard}>
              {computeWeeklyTasks(activities ?? [], now, currentLevel).map((weeklyTask, index) => (
                <TaskRow
                  isLast={index === 3}
                  key={weeklyTask.id}
                  task={weeklyTask}
                />
              ))}
            </Card>
          </View>

          <View style={styles.section}>
            <SectionHeader title="Last 7 days" />
            <Card>
              <View style={styles.ringRow}>
                <ProgressRing
                  accessibilityLabel={
                    referenceMinutes
                      ? `${weeklyMinutes} of ${referenceMinutes} reference minutes completed in the last 7 days`
                      : `${weeklyMinutes} active minutes in the last 7 days`
                  }
                  progress={
                    referenceMinutes
                      ? getProgressFraction(weeklyMinutes, referenceMinutes)
                      : 0
                  }
                  size={116}
                  strokeWidth={12}
                >
                  <AppText variant="title">{weeklyMinutes}</AppText>
                  <AppText muted variant="caption">
                    min
                  </AppText>
                </ProgressRing>
                <View style={styles.ringText}>
                  <AppText variant="subtitle">
                    {summary.lastSevenDays.count === 0
                      ? 'No activity yet'
                      : `${summary.lastSevenDays.count} ${
                          summary.lastSevenDays.count === 1 ? 'activity' : 'activities'
                        }`}
                  </AppText>
                  <AppText muted>
                    {formatDistance(summary.lastSevenDays.distanceMeters)} covered
                  </AppText>
                  {(() => {
                    const previous = summarizeActivities(
                      activities ?? [],
                      new Date(now.getTime() - 7 * 86_400_000),
                    ).lastSevenDays;
                    const current = summary.lastSevenDays.durationSeconds;
                    const delta = previous.durationSeconds === 0
                      ? null
                      : Math.round(((current - previous.durationSeconds) / previous.durationSeconds) * 100);

                    return (
                      <AppText muted variant="caption">
                        {delta === null
                          ? 'No data from the previous week to compare yet'
                          : `${delta >= 0 ? '+' : ''}${delta}% active time vs the previous 7 days`}
                      </AppText>
                    );
                  })()}
                  {referenceMinutes ? (
                    <AppText muted variant="caption">
                      Reference: {referenceMinutes} min a week, based on WHO
                      guidance for {isMinor ? 'children and adolescents' : 'adults'}.
                      This is a reference target, not your personal goal.
                    </AppText>
                  ) : null}
                </View>
              </View>
            </Card>
          </View>

          <View style={styles.section}>
            <SectionHeader caption="Based on your saved activities" title="Your goals" />
            {goalsQuery.isPending ? (
              <SkeletonCard label="Loading your goals" lines={2} />
            ) : goalsQuery.isError ? (
              <ErrorState
                isRetrying={goalsQuery.isFetching}
                message={getErrorMessage(goalsQuery.error)}
                onRetry={() => void goalsQuery.refetch()}
              />
            ) : featuredGoals.length === 0 ? (
              <Card>
                <EmptyState
                  actionTitle="Create a goal"
                  description="Set a daily or weekly active-minutes target."
                  icon="flag-checkered"
                  onAction={() => openGoalForm()}
                  title="No active goals"
                />
              </Card>
            ) : (
              <>
                {featuredGoals.map((goal) => (
                  <GoalCard
                    goal={goal}
                    key={goal.id}
                    progress={computeGoalProgress(goal, activities ?? [], now)}
                  />
                ))}
                <AppButton
                  onPress={() => router.push('/(tabs)/progress')}
                  title="Manage goals"
                  variant="ghost"
                />
              </>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader title="Recent activities" />
            {recentActivities.length === 0 ? (
              <Card>
                <EmptyState
                  actionTitle="Start walking"
                  description="Record your first walk or jog and it will show up here."
                  icon="shoe-sneaker"
                  onAction={() => openRecorder('walking')}
                  title="No activities yet"
                />
              </Card>
            ) : (
              <>
                {recentActivities.map((activity) => (
                  <ActivityCard activity={activity} key={activity.id} />
                ))}
                <AppButton
                  onPress={() => router.push('/(tabs)/progress')}
                  title="View all progress"
                  variant="ghost"
                />
              </>
            )}
          </View>
        </>
        ) : (
          <Card>
            <EmptyState
              actionTitle="Start your first walk"
              description="Your stats, tasks, goals, and history will fill in here as you get moving."
              icon="run"
              onAction={() => openRecorder('walking')}
              title="Ready when you are"
            />
          </Card>
        )
      ) : null}

      <View style={styles.section}>
        <SectionHeader
          caption="From your saved activities, not medical advice"
          title="Recommendations"
        />
        {recommendationsQuery.isPending ? (
          <SkeletonCard label="Preparing recommendations" lines={3} />
        ) : recommendationsQuery.isError ? (
          <ErrorState
            isRetrying={recommendationsQuery.isFetching}
            message={getErrorMessage(recommendationsQuery.error)}
            onRetry={() => void recommendationsQuery.refetch()}
          />
        ) : recommendationsQuery.data ? (
          <>
            {recommendationsQuery.data.check_in?.due ? (
              <Card>
                <View style={styles.tipRow}>
                  <MaterialCommunityIcons
                    color={theme.colors.primaryText}
                    name="clipboard-check-outline"
                    size={24}
                  />
                  <View style={styles.tipText}>
                    <AppText variant="subtitle">Time for your check-in</AppText>
                    <AppText muted>
                      {recommendationsQuery.data.check_in.days_since === null
                        ? 'Log your current weight so your stats and tips stay accurate.'
                        : `It's been ${recommendationsQuery.data.check_in.days_since} days. Update your weight to keep your stats and tips accurate.`}
                    </AppText>
                  </View>
                </View>
                <TextField
                  error={checkinError ?? undefined}
                  keyboardType="decimal-pad"
                  label="Weight (kg)"
                  onChangeText={(text) => {
                    setCheckinWeight(text);
                    setCheckinError(null);
                  }}
                  placeholder="e.g. 62"
                  value={checkinWeight}
                />
                <AppButton
                  icon="check"
                  loading={checkinMutation.isPending}
                  onPress={() => {
                    const weight = Number(checkinWeight.replace(',', '.'));

                    if (!checkinWeight.trim() || Number.isNaN(weight) || weight < 10 || weight > 300) {
                      setCheckinError('Enter a weight between 10 and 300 kg.');

                      return;
                    }

                    checkinMutation.mutate(weight);
                  }}
                  title="Save check-in"
                />
              </Card>
            ) : null}
            {recommendationsQuery.data.recommendations.slice(0, 3).map((recommendation) => (
              <Card key={recommendation.type}>
                <View style={styles.tipRow}>
                  <MaterialCommunityIcons
                    color={theme.colors.primaryText}
                    name="lightbulb-on-outline"
                    size={24}
                  />
                  <View style={styles.tipText}>
                    <AppText variant="subtitle">{recommendation.title}</AppText>
                    <AppText muted>{recommendation.body}</AppText>
                    <AppText muted variant="caption">
                      {recommendation.evidence}
                    </AppText>
                    {recommendation.type === 'goal_setup' && recommendation.meta?.suggested_minutes ? (
                      <AppButton
                        icon="target"
                        onPress={() =>
                          router.push({
                            params: {
                              suggestedMinutes: String(recommendation.meta?.suggested_minutes),
                            },
                            pathname: '/goal-form',
                          })
                        }
                        title={`Set a ${recommendation.meta.suggested_minutes}-min daily goal`}
                      />
                    ) : null}
                  </View>
                </View>
              </Card>
            ))}
          </>
        ) : null}
      </View>
    </Screen>
    <AssistantBubble />
    </View>
  );
}

const styles = StyleSheet.create({
  tasksCard: {
    gap: 0,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  taskBody: {
    flex: 1,
    gap: 4,
  },
  taskFill: {
    borderRadius: 3,
    height: '100%',
  },
  taskHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  taskRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 10,
  },
  taskTrack: {
    borderRadius: 3,
    height: 6,
    overflow: 'hidden',
    width: '100%',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionItem: {
    flex: 1,
  },
  section: {
    gap: 10,
  },
  todayCard: {
    padding: 16,
  },
  todayStat: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  todayIcon: {
    alignItems: 'center',
    borderRadius: 16,
    height: 34,
    justifyContent: 'center',
    marginBottom: 2,
    width: 34,
  },
  todayRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  hydrateRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  waterTrack: {
    borderRadius: 6,
    height: 10,
    overflow: 'hidden',
  },
  waterFill: {
    borderRadius: 6,
    height: 10,
  },
  todayDivider: {
    alignSelf: 'stretch',
    marginVertical: 6,
    width: StyleSheet.hairlineWidth,
  },
  ringRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
  },
  ringText: {
    flex: 1,
    gap: 4,
  },
  tipRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  tipText: {
    flex: 1,
    gap: 2,
  },
});
