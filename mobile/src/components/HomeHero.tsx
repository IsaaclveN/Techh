import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { levelMilestones, nextMilestoneStart, type LevelProgress } from '@/activities/achievements';
import { AppText } from '@/components/AppText';
import { GradientCard } from '@/components/GradientCard';
import { StatusPill } from '@/components/StatusPill';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useTheme } from '@/theme/useTheme';

type HomeHeroProps = {
  title: string;
  subtitle: string;
  level: LevelProgress | null;
  streakDays: number;
};

export function HomeHero({ title, subtitle, level, streakDays }: HomeHeroProps) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const milestones = level ? levelMilestones() : [];

  return (
    <GradientCard>
      <View style={styles.topRow}>
        <View style={styles.greeting}>
          <AppText style={{ color: theme.colors.onHeroMuted }} variant="label">
            {subtitle}
          </AppText>
          <AppText accessibilityRole="header" style={{ color: theme.colors.onHero }} variant="display">
            {title}
          </AppText>
        </View>
        <ThemeToggle onHero />
      </View>

      {level ? (
        <Pressable
          accessibilityHint="Shows the XP needed for every level title"
          accessibilityRole="button"
          onPress={() => setExpanded((open) => !open)}
          style={({ pressed }) => [styles.levelBlock, { opacity: pressed ? 0.9 : 1 }]}
        >
          <View style={styles.levelRow}>
            <AppText style={{ color: theme.colors.onHero, fontWeight: '700' }} variant="subtitle">
              Level {level.level} · {level.title}
            </AppText>
            <View style={styles.levelBadges}>
              {streakDays > 0 ? (
                <StatusPill icon="fire" label={`${streakDays}-day streak`} tone="warning" />
              ) : null}
              <MaterialCommunityIcons
                color={theme.colors.onHeroMuted}
                name={expanded ? 'chevron-up' : 'chevron-down'}
                size={20}
              />
            </View>
          </View>
          <View
            accessibilityLabel={`${level.xpIntoLevel} of ${level.xpForNextLevel} XP to the next level`}
            accessibilityRole="progressbar"
            style={[styles.track, { backgroundColor: theme.colors.heroOverlay }]}
          >
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: theme.colors.onHero,
                  width: `${Math.max(4, Math.round(level.fraction * 100))}%`,
                },
              ]}
            />
          </View>
          <AppText style={{ color: theme.colors.onHeroMuted }} variant="caption">
            {level.xpForNextLevel - level.xpIntoLevel} XP to Level {level.level + 1} · 10 XP per active minute
          </AppText>

          {expanded ? (
            <View style={[styles.ladder, { borderTopColor: theme.colors.heroOverlay }]}>
              {milestones.map((milestone) => {
                const achieved = level.totalXp >= milestone.startXp;
                const isCurrent = milestone.level === level.level;

                return (
                  <View key={milestone.level} style={styles.milestoneRow}>
                    <MaterialCommunityIcons
                      color={achieved ? theme.colors.onHero : theme.colors.onHeroMuted}
                      name={achieved ? 'check-circle' : 'circle-outline'}
                      size={16}
                    />
                    <AppText
                      style={{
                        color: isCurrent ? theme.colors.onHero : theme.colors.onHeroMuted,
                        flex: 1,
                        fontWeight: isCurrent ? '700' : '500',
                      }}
                      variant="caption"
                    >
                      Level {milestone.level} · {milestone.title}
                    </AppText>
                    <AppText style={{ color: theme.colors.onHeroMuted }} variant="caption">
                      {isCurrent
                        ? 'You are here'
                        : achieved
                          ? `${milestone.startXp} XP`
                          : `${milestone.startXp - level.totalXp} XP to go`}
                    </AppText>
                  </View>
                );
              })}
              {level.level >= milestones.length ? (
                <View style={styles.milestoneRow}>
                  <MaterialCommunityIcons
                    color={theme.colors.onHeroMuted}
                    name="circle-outline"
                    size={16}
                  />
                  <AppText style={{ color: theme.colors.onHeroMuted, flex: 1 }} variant="caption">
                    Level {level.level + 1} · {milestones[milestones.length - 1].title}
                  </AppText>
                  <AppText style={{ color: theme.colors.onHeroMuted }} variant="caption">
                    {nextMilestoneStart(level.level) - level.totalXp} XP to go
                  </AppText>
                </View>
              ) : null}
              <AppText style={{ color: theme.colors.onHeroMuted }} variant="caption">
                Earn 10 XP for every active minute you log.
              </AppText>
            </View>
          ) : null}
        </Pressable>
      ) : null}
    </GradientCard>
  );
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  greeting: {
    flex: 1,
    gap: 2,
  },
  levelBlock: {
    gap: 8,
  },
  levelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  levelBadges: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  track: {
    borderRadius: 6,
    height: 10,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 6,
    height: 10,
  },
  ladder: {
    borderTopWidth: 1,
    gap: 8,
    marginTop: 4,
    paddingTop: 10,
  },
  milestoneRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
});
