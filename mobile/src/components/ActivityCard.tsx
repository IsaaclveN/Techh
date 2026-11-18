import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import type { ActivityRecord } from '@/api/types';
import { formatActivityDate } from '@/activities/dateLabels';
import {
  formatAveragePace,
  formatDistance,
  formatDuration,
} from '@/activities/format';
import { buildActivityShareText } from '@/activities/share';
import { AppText } from '@/components/AppText';
import { RouteMap } from '@/components/RouteMap';
import { Card } from '@/components/Card';
import { useTheme } from '@/theme/useTheme';

export function ActivityCard({ activity }: { activity: ActivityRecord }) {
  const theme = useTheme();
  const isWalking = activity.activity_type === 'walking';
  const hasDistance = Number.isFinite(activity.distance_m) && activity.distance_m > 0;
  const hasDuration = Number.isFinite(activity.duration_seconds) && activity.duration_seconds > 0;
  const pace = hasDistance && hasDuration
    ? formatAveragePace(activity.distance_m, activity.duration_seconds)
    : null;
  const metrics = [
    hasDistance ? formatDistance(activity.distance_m) : null,
    hasDuration ? formatDuration(activity.duration_seconds) : null,
    pace,
  ].filter((metric): metric is string => metric !== null);
  const title = isWalking ? 'Walk' : 'Jog';
  const sourceLabel = activity.source === 'gps' ? 'GPS-reported' : 'Manual entry';

  return (
    <Card
      style={styles.card}
    >
      <View
        accessibilityLabel={`${title}, ${formatActivityDate(activity.started_at)}, ${sourceLabel}. ${metrics.join(', ')}`}
        accessible
        style={styles.row}
      >
        <View
          style={[
            styles.icon,
            { backgroundColor: theme.colors.primarySurface },
          ]}
        >
          <MaterialCommunityIcons
            color={theme.colors.primaryText}
            name={isWalking ? 'walk' : 'run'}
            size={26}
          />
        </View>
        <View style={styles.details}>
          <View style={styles.titleRow}>
            <AppText variant="subtitle">{title}</AppText>
            <AppText muted variant="caption">
              {sourceLabel}
            </AppText>
          </View>
          <AppText muted variant="label">
            {formatActivityDate(activity.started_at)}
          </AppText>
          {metrics.length > 0 ? (
            <View style={styles.metrics}>
              {metrics.map((metric) => (
                <AppText key={metric} style={{ fontWeight: '600' }}>
                  {metric}
                </AppText>
              ))}
            </View>
          ) : null}
        </View>
        <Pressable
          accessibilityLabel={`Share this ${title.toLowerCase()}`}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            void Share.share({ message: buildActivityShareText(activity) }).catch(() => undefined);
          }}
          style={({ pressed }) => [
            styles.shareButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <MaterialCommunityIcons
            color={theme.colors.primaryText}
            name="share-variant-outline"
            size={20}
          />
        </Pressable>
      </View>
      {activity.route && activity.route.length >= 2 ? (
        <RouteMap height={120} points={activity.route} useRealMap />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  icon: {
    alignItems: 'center',
    borderRadius: 26,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  details: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 4,
  },
  shareButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
  },
});
