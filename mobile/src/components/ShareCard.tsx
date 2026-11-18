import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { ActivityRecord } from '@/api/types';
import { formatActivityDate } from '@/activities/dateLabels';
import {
  describePace,
  formatAveragePace,
  formatAverageSpeed,
  formatDistance,
  formatDuration,
} from '@/activities/format';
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
  const speed = formatAverageSpeed(activity.distance_m, activity.duration_seconds);
  const paceLabel = describePace(activity.distance_m, activity.duration_seconds);
  const xp = Math.max(0, Math.round(activity.duration_seconds / 60)) * 10;
  const kind = activity.activity_type === 'walking' ? 'Walking' : 'Jogging';
  const footer = [streakDays ? `${streakDays}-day streak` : null, levelTitle ? `Level ${levelTitle}` : null]
    .filter(Boolean)
    .join('  ·  ');

  return (
    <View collapsable={false} ref={ref} style={styles.outer}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <MaterialCommunityIcons color="#FFFFFF" name="heart-pulse" size={18} />
            </View>
            <AppText style={styles.brandName}>HealthSync</AppText>
          </View>
          <View style={styles.kindChip}>
            <MaterialCommunityIcons
              color="#0F766E"
              name={activity.activity_type === 'walking' ? 'walk' : 'run'}
              size={14}
            />
            <AppText style={styles.kindText}>{kind}</AppText>
          </View>
        </View>

        <AppText style={styles.date}>{formatActivityDate(activity.started_at)}</AppText>

        {activity.route && activity.route.length >= 2 ? (
          <RouteMap
            backgroundColor="#EEF9F7"
            gridColor="#D3EBE6"
            height={150}
            points={activity.route}
            strokeColor="#0F766E"
          />
        ) : null}

        <View style={styles.distanceBlock}>
          <AppText style={styles.distance}>{formatDistance(activity.distance_m)}</AppText>
          {paceLabel ? <AppText style={styles.paceLabel}>{paceLabel}</AppText> : null}
        </View>

        <View style={styles.statRow}>
          <View style={styles.stat}>
            <AppText style={styles.statValue}>{formatDuration(activity.duration_seconds)}</AppText>
            <AppText style={styles.statLabel}>Time</AppText>
          </View>
          {pace ? (
            <View style={styles.stat}>
              <AppText style={styles.statValue}>{pace}</AppText>
              <AppText style={styles.statLabel}>{speed ? `Pace · ${speed}` : 'Pace'}</AppText>
            </View>
          ) : null}
          <View style={styles.stat}>
            <AppText style={styles.statValue}>+{xp} XP</AppText>
            <AppText style={styles.statLabel}>Earned</AppText>
          </View>
        </View>

        {footer ? <AppText style={styles.footer}>{footer}</AppText> : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  outer: { width: 340 },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CFE6E2',
    borderRadius: 24,
    borderWidth: 1,
    gap: 14,
    padding: 22,
  },
  headerRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  brand: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  logo: {
    alignItems: 'center',
    backgroundColor: '#0F766E',
    borderRadius: 9,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  brandName: { color: '#1F2937', fontSize: 15, fontWeight: '800' },
  kindChip: {
    alignItems: 'center',
    backgroundColor: '#CCFBF1',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  kindText: { color: '#0F766E', fontSize: 12, fontWeight: '700' },
  date: { color: '#4B5563', fontSize: 12 },
  distanceBlock: { gap: 2 },
  distance: { color: '#1F2937', fontSize: 40, fontWeight: '800', lineHeight: 46 },
  paceLabel: { color: '#0F766E', fontSize: 13, fontWeight: '700' },
  statRow: {
    borderTopColor: '#CFE6E2',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 18,
    paddingTop: 14,
  },
  stat: { gap: 2 },
  statValue: { color: '#1F2937', fontSize: 15, fontWeight: '700' },
  statLabel: { color: '#4B5563', fontSize: 11 },
  footer: { color: '#0F766E', fontSize: 12 },
});
