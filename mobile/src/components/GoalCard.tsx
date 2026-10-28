import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatMinutes } from '@/activities/dateLabels';
import type { GoalRecord } from '@/api/types';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ProgressRing } from '@/components/ProgressRing';
import { StatusPill } from '@/components/StatusPill';
import type { GoalProgress } from '@/goals/progress';
import { describeGoalType, goalDisplayTitle } from '@/goals/progress';
import { useTheme } from '@/theme/useTheme';

type GoalCardProps = {
  goal: GoalRecord;
  progress: GoalProgress;
  actions?: ReactNode;
};

export function GoalCard({ goal, progress, actions }: GoalCardProps) {
  const theme = useTheme();
  const percent = Math.round(progress.fraction * 100);

  if (!goal.is_active) {
    return (
      <Card>
        <View style={styles.row}>
          <View
            style={[
              styles.pausedCircle,
              { backgroundColor: theme.colors.surfaceMuted },
            ]}
          >
            <MaterialCommunityIcons
              color={theme.colors.muted}
              name="pause-circle-outline"
              size={30}
            />
          </View>
          <View style={styles.info}>
            <AppText variant="subtitle">{goalDisplayTitle(goal)}</AppText>
            <AppText muted>
              {describeGoalType(goal)} · {formatMinutes(progress.targetSeconds)}{' '}
              {goal.period === 'daily' ? 'each day' : 'each week'}
            </AppText>
            <StatusPill icon="pause" label="Paused" tone="neutral" />
          </View>
        </View>
        {actions}
      </Card>
    );
  }

  return (
    <Card>
      <View style={styles.row}>
        <ProgressRing
          accessibilityLabel={`${percent}% of goal reached ${progress.periodLabel}`}
          progress={progress.fraction}
          size={68}
          strokeWidth={8}
        >
          <AppText variant="label">{`${percent}%`}</AppText>
        </ProgressRing>
        <View style={styles.info}>
          <AppText variant="subtitle">{goalDisplayTitle(goal)}</AppText>
          <AppText muted>
            {describeGoalType(goal)} · {progress.periodLabel}
          </AppText>
          <AppText variant="label">
            {formatMinutes(progress.achievedSeconds)} of{' '}
            {formatMinutes(progress.targetSeconds)}
          </AppText>
          {progress.isComplete ? (
            <StatusPill icon="check" label="Goal reached" tone="success" />
          ) : null}
        </View>
      </View>
      {actions}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
  },
  pausedCircle: {
    alignItems: 'center',
    borderRadius: 34,
    height: 68,
    justifyContent: 'center',
    width: 68,
  },
  info: {
    flex: 1,
    gap: 6,
  },
});
