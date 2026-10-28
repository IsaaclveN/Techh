import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import type { Celebration } from '@/activities/achievements';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { StatusPill } from '@/components/StatusPill';
import { useTheme } from '@/theme/useTheme';

export function CelebrationCard({ celebration }: { celebration: Celebration }) {
  const theme = useTheme();
  const headline = celebration.leveledUp
    ? `Level up! You're now Level ${celebration.level}`
    : celebration.personalBests.length > 0
      ? 'New personal best!'
      : 'Great work!';

  return (
    <Card tone="primary">
      <View accessibilityLiveRegion="polite" style={styles.header}>
        <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
          <MaterialCommunityIcons
            color={theme.colors.onPrimary}
            name={celebration.leveledUp || celebration.personalBests.length > 0 ? 'trophy' : 'star'}
            size={28}
          />
        </View>
        <View style={styles.headerText}>
          <AppText variant="subtitle">{headline}</AppText>
          <AppText muted>
            +{celebration.xpGained} XP · {celebration.levelTitle}
          </AppText>
        </View>
      </View>

      <View style={styles.pills}>
        {celebration.streakDays > 0 ? (
          <StatusPill
            icon="fire"
            label={`${celebration.streakDays}-day streak${celebration.streakIncreased ? ' · +1' : ''}`}
            tone="warning"
          />
        ) : null}
        {celebration.personalBests.map((best) => (
          <StatusPill icon="medal-outline" key={best} label={`PB: ${best}`} tone="success" />
        ))}
        {celebration.newAchievements.map((title) => (
          <StatusPill icon="trophy-outline" key={title} label={`Unlocked: ${title}`} tone="success" />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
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
  headerText: {
    flex: 1,
    gap: 2,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
