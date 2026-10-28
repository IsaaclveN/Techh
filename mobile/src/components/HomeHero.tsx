import { StyleSheet, View } from 'react-native';

import type { LevelProgress } from '@/activities/achievements';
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
        <View style={styles.levelBlock}>
          <View style={styles.levelRow}>
            <AppText style={{ color: theme.colors.onHero, fontWeight: '700' }} variant="subtitle">
              Level {level.level} · {level.title}
            </AppText>
            {streakDays > 0 ? (
              <StatusPill icon="fire" label={`${streakDays}-day streak`} tone="warning" />
            ) : null}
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
        </View>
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
  track: {
    borderRadius: 6,
    height: 10,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 6,
    height: 10,
  },
});
