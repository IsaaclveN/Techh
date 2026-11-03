import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { ActivityRecord } from '@/api/types';
import { formatAveragePace, formatDistance, formatDuration } from '@/activities/format';
import { AppText } from '@/components/AppText';
import { RouteMap } from '@/components/RouteMap';

export type ShareCardProps = {
  activity: ActivityRecord;
  streakDays?: number;
  levelTitle?: string;
};

export const ShareCard = forwardRef<ComponentRef<typeof View>, ShareCardProps>(function ShareCard(
  { activity, streakDays, levelTitle },
  ref,
) {
  const pace = formatAveragePace(activity.distance_m, activity.duration_seconds);
  const xp = Math.max(0, Math.round(activity.duration_seconds / 60)) * 10;
  const kind = activity.activity_type === 'walking' ? 'Walking' : 'Jogging';

  return (
    <View collapsable={false} ref={ref} style={styles.outer}>
      <View style={styles.card}>
        <View style={styles.brandRow}>
          <MaterialCommunityIcons color="#38c6d9" name="run-fast" size={16} />
          <AppText style={styles.brand}>HealthSync · {kind}</AppText>
        </View>

        {activity.route && activity.route.length >= 2 ? (
          <RouteMap backgroundColor="#1a323b" height={170} points={activity.route} strokeColor="#38c6d9" />
        ) : null}

        <AppText style={styles.distance}>{formatDistance(activity.distance_m)}</AppText>

        <View style={styles.statRow}>
          <View>
            <AppText style={styles.statValue}>{formatDuration(activity.duration_seconds)}</AppText>
            <AppText style={styles.statLabel}>time</AppText>
          </View>
          {pace ? (
            <View>
              <AppText style={styles.statValue}>{pace}</AppText>
              <AppText style={styles.statLabel}>pace</AppText>
            </View>
          ) : null}
          <View>
            <AppText style={styles.statValue}>+{xp} XP</AppText>
            <AppText style={styles.statLabel}>earned</AppText>
          </View>
        </View>

        {streakDays || levelTitle ? (
          <AppText style={styles.footer}>
            {[streakDays ? `${streakDays}-day streak` : null, levelTitle ? `Lv ${levelTitle}` : null]
              .filter(Boolean)
              .join('  ·  ')}
          </AppText>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  outer: { width: 340 },
  card: { backgroundColor: '#0f2a33', borderColor: '#1e3a44', borderRadius: 22, borderWidth: 1, gap: 14, padding: 22 },
  brandRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  brand: { color: '#38c6d9', fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  distance: { color: '#eaf6f8', fontSize: 34, fontWeight: '800' },
  statRow: { flexDirection: 'row', gap: 20 },
  statValue: { color: '#eaf6f8', fontSize: 15, fontWeight: '700' },
  statLabel: { color: '#7fa8b3', fontSize: 11 },
  footer: { color: '#9fd8e0', fontSize: 12, marginTop: 4 },
});
