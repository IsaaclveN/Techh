import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { computeMilestones, getUnlockedAchievementIds, type Achievement } from '@/activities/achievements';
import { markAchievementsSeen } from '@/activities/seenAchievements';
import { buildAchievementShareText } from '@/activities/share';
import { useActivities } from '@/activities/useActivities';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { ProgressRing } from '@/components/ProgressRing';
import { SkeletonCard } from '@/components/Skeleton';
import { ErrorState } from '@/components/ErrorState';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { StatusPill } from '@/components/StatusPill';
import { useTheme } from '@/theme/useTheme';

function AchievementCard({ achievement }: { achievement: Achievement }) {
  const theme = useTheme();
  const progress = Math.min(1, achievement.current / achievement.target);

  return (
    <Card
      style={
        achievement.unlocked
          ? { borderColor: theme.colors.accent, borderWidth: 1 }
          : null
      }
    >
      <View style={styles.achievementRow}>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: achievement.unlocked
                ? theme.colors.primarySurface
                : theme.colors.surfaceMuted,
            },
          ]}
        >
          <MaterialCommunityIcons
            color={achievement.unlocked ? theme.colors.primaryText : theme.colors.muted}
            name={achievement.unlocked ? 'trophy' : 'trophy-outline'}
            size={28}
          />
        </View>
        <View style={styles.achievementInfo}>
          <AppText variant="subtitle">{achievement.title}</AppText>
          <AppText muted>{achievement.description}</AppText>
          {achievement.unlocked ? (
            <View style={styles.unlockedRow}>
              <StatusPill icon="check" label="Unlocked" tone="success" />
              <Pressable
                accessibilityLabel={`Share ${achievement.title} achievement`}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => {
                  void Share.share({ message: buildAchievementShareText(achievement.title) }).catch(() => undefined);
                }}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              >
                <MaterialCommunityIcons
                  color={theme.colors.primaryText}
                  name="share-variant-outline"
                  size={18}
                />
              </Pressable>
            </View>
          ) : (
            <View style={styles.progressRow}>
              <View
                style={[
                  styles.track,
                  { backgroundColor: theme.colors.surfaceMuted },
                ]}
              >
                <View
                  style={[
                    styles.fill,
                    {
                      backgroundColor: theme.colors.accent,
                      width: `${Math.round(progress * 100)}%`,
                    },
                  ]}
                />
              </View>
              <AppText muted variant="caption">
                {achievement.current} / {achievement.target} · {Math.round(progress * 100)}%
              </AppText>
            </View>
          )}
        </View>
      </View>
    </Card>
  );
}

export default function AchievementsScreen() {
  const activitiesQuery = useActivities();
  const [now, setNow] = useState(() => new Date());
  const [isFocused, setIsFocused] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      setIsFocused(true);

      return () => setIsFocused(false);
    }, []),
  );
  const queryClient = useQueryClient();
  const activities = activitiesQuery.data;
  const milestones = activities ? computeMilestones(activities, now) : null;

  useEffect(() => {
    if (!isFocused || !activities) {
      return;
    }

    void markAchievementsSeen(getUnlockedAchievementIds(activities, now)).then(
      (merged) => queryClient.setQueryData(['achievements-seen'], merged),
    );
  }, [activities, isFocused, now, queryClient]);
  const unlockedCount = milestones
    ? milestones.achievements.filter((achievement) => achievement.unlocked).length
    : 0;

  return (
    <Screen
      onRefresh={() => void activitiesQuery.refetch()}
      refreshing={activitiesQuery.isRefetching}
    >
      <ScreenHeader
        subtitle="Milestones from your saved activities."
        title="Achievements"
      />

      {activitiesQuery.isPending ? (
        <SkeletonCard label="Loading your achievements" lines={4} />
      ) : activitiesQuery.isError ? (
        <ErrorState
          isRetrying={activitiesQuery.isFetching}
          message={getErrorMessage(activitiesQuery.error)}
          onRetry={() => void activitiesQuery.refetch()}
        />
      ) : milestones ? (
        <>
          <FadeIn>
            <Card tone="primary">
              <View style={styles.summaryRow}>
                <ProgressRing
                  accessibilityLabel={`${unlockedCount} of ${milestones.achievements.length} milestones unlocked`}
                  progress={milestones.achievements.length ? unlockedCount / milestones.achievements.length : 0}
                  size={84}
                  strokeWidth={9}
                >
                  <AppText variant="subtitle">
                    {unlockedCount}/{milestones.achievements.length}
                  </AppText>
                </ProgressRing>
                <View style={styles.summaryText}>
                  <AppText variant="subtitle">
                    {unlockedCount === milestones.achievements.length
                      ? 'Every milestone unlocked'
                      : unlockedCount === 0
                        ? 'Your first badge is close'
                        : 'Keep the streak going'}
                  </AppText>
                  <AppText muted variant="caption">
                    Save activities to unlock new milestones and earn badges you can share.
                  </AppText>
                </View>
              </View>
            </Card>
          </FadeIn>
          <View style={styles.section}>
            <SectionHeader
              caption={`${unlockedCount} of ${milestones.achievements.length} unlocked`}
              title="Milestones"
            />
            {[...milestones.achievements]
              .sort((x, y) => Number(y.unlocked) - Number(x.unlocked))
              .map((achievement, index) => (
                <FadeIn delay={Math.min(index, 8) * 50} key={achievement.id}>
                  <AchievementCard achievement={achievement} />
                </FadeIn>
              ))}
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
  summaryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
  },
  summaryText: {
    flex: 1,
    gap: 4,
  },
  achievementRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  badge: {
    alignItems: 'center',
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  achievementInfo: {
    flex: 1,
    gap: 6,
  },
  progressRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  unlockedRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  track: {
    borderRadius: 4,
    flex: 1,
    height: 8,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 4,
    height: 8,
  },
});
