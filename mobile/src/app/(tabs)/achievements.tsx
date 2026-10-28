import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { computeMilestones, getUnlockedAchievementIds, type Achievement } from '@/activities/achievements';
import { markAchievementsSeen } from '@/activities/seenAchievements';
import { buildAchievementShareText } from '@/activities/share';
import { useActivities } from '@/activities/useActivities';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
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
    <Card>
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
                {achievement.current} / {achievement.target}
              </AppText>
            </View>
          )}
        </View>
      </View>
    </Card>
  );
}

export default function AchievementsScreen() {
  const theme = useTheme();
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
        <Card>
          <View style={styles.loading}>
            <ActivityIndicator color={theme.colors.primary} />
            <AppText muted>Loading your achievements…</AppText>
          </View>
        </Card>
      ) : activitiesQuery.isError ? (
        <ErrorState
          isRetrying={activitiesQuery.isFetching}
          message={getErrorMessage(activitiesQuery.error)}
          onRetry={() => void activitiesQuery.refetch()}
        />
      ) : milestones ? (
        <>
          <View style={styles.section}>
              <SectionHeader
                caption={`${unlockedCount} of ${milestones.achievements.length} unlocked`}
                title="Milestones"
              />
              {milestones.achievements.map((achievement) => (
                <AchievementCard achievement={achievement} key={achievement.id} />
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
  tileRow: {
    flexDirection: 'row',
    gap: 10,
  },
  loading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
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
