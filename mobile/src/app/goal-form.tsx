import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { getErrorMessage, getFieldErrors } from '@/api/errors';
import type { GoalActivityType, GoalPeriod, GoalPayload } from '@/api/types';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ErrorState } from '@/components/ErrorState';
import { InlineMessage } from '@/components/InlineMessage';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TextField } from '@/components/TextField';
import { minutesToSeconds } from '@/goals/progress';
import { useCreateGoal, useGoals, useUpdateGoal } from '@/goals/useGoals';
import { useTheme } from '@/theme/useTheme';

const DAILY_MAX_MINUTES = 1440;
const WEEKLY_MAX_MINUTES = 10080;
const MIN_TARGET_MINUTES = 1;

type ActivityChoice = 'both' | 'walking' | 'jogging';

function choiceToActivityType(choice: ActivityChoice): GoalActivityType {
  return choice === 'both' ? null : choice;
}

export default function GoalFormScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ goalId?: string; suggestedMinutes?: string }>();
  const goalId = params.goalId ? Number(params.goalId) : null;
  const isEditing = goalId !== null && Number.isSafeInteger(goalId);

  const goalsQuery = useGoals();
  const createMutation = useCreateGoal();
  const updateMutation = useUpdateGoal();

  const goal = isEditing
    ? goalsQuery.data?.find((candidate) => candidate.id === goalId)
    : undefined;

  const [title, setTitle] = useState('');
  const [activityChoice, setActivityChoice] = useState<ActivityChoice>('both');
  const [period, setPeriod] = useState<GoalPeriod>('daily');
  const [targetMinutes, setTargetMinutes] = useState(
    params.suggestedMinutes && !goalId ? params.suggestedMinutes : '30',
  );
  const [titleError, setTitleError] = useState<string | undefined>();
  const [targetError, setTargetError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [initializedFor, setInitializedFor] = useState<number | null>(null);

  if (goal && initializedFor !== goal.id) {
    setInitializedFor(goal.id);
    setTitle(goal.title ?? '');
    setActivityChoice(goal.activity_type ?? 'both');
    setPeriod(goal.period);
    setTargetMinutes(String(Math.round(goal.target_value / 60)));
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const maxMinutes = useMemo(
    () => (period === 'daily' ? DAILY_MAX_MINUTES : WEEKLY_MAX_MINUTES),
    [period],
  );

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/progress');
    }
  }

  function validate(): number | null {
    const trimmed = targetMinutes.trim();
    const minutes = trimmed === '' ? Number.NaN : Number(trimmed);

    if (!Number.isFinite(minutes)) {
      setTargetError('Enter a target in minutes.');
      return null;
    }

    const seconds = minutesToSeconds(minutes);

    if (seconds === null) {
      setTargetError('Enter a target greater than zero.');
      return null;
    }

    if (seconds < MIN_TARGET_MINUTES * 60) {
      setTargetError(`Target must be at least ${MIN_TARGET_MINUTES} minute.`);
      return null;
    }

    if (seconds > maxMinutes * 60) {
      setTargetError(
        `A ${period} goal can't exceed ${maxMinutes.toLocaleString()} minutes.`,
      );
      return null;
    }

    return seconds;
  }

  function handleError(error: unknown) {
    const errors = getFieldErrors(error);
    setTitleError(errors.title);
    setTargetError(errors.target_value);
    setFormError(
      errors.title || errors.target_value ? null : getErrorMessage(error),
    );
  }

  function submit() {
    setTitleError(undefined);
    setTargetError(undefined);
    setFormError(null);

    const targetSeconds = validate();

    if (targetSeconds === null) {
      return;
    }

    const payload: GoalPayload = {
      title: title.trim() || null,
      metric: 'duration',
      activity_type: choiceToActivityType(activityChoice),
      period,
      target_value: targetSeconds,
    };

    const options = { onSuccess: goBack, onError: handleError };

    if (isEditing && goal) {
      updateMutation.mutate({ id: goal.id, payload }, options);
    } else {
      createMutation.mutate(payload, options);
    }
  }

  if (isEditing && goalsQuery.isPending) {
    return (
      <Screen>
        <ScreenHeader title="Edit goal" />
        <Card>
          <View style={styles.loading}>
            <ActivityIndicator color={theme.colors.primary} />
            <AppText muted>Loading your goal…</AppText>
          </View>
        </Card>
      </Screen>
    );
  }

  if (isEditing && (goalsQuery.isError || (goalsQuery.data && !goal))) {
    return (
      <Screen>
        <ScreenHeader title="Edit goal" />
        <ErrorState
          isRetrying={goalsQuery.isFetching}
          message={
            goalsQuery.isError
              ? getErrorMessage(goalsQuery.error)
              : 'This goal could not be found. It may have been deleted.'
          }
          onRetry={() => void goalsQuery.refetch()}
        />
        <AppButton onPress={goBack} title="Back" variant="secondary" />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        subtitle={
          isEditing
            ? 'Update your wellness goal.'
            : 'Set a duration goal for your walks and jogs.'
        }
        title={isEditing ? 'Edit goal' : 'New goal'}
      />

      {formError ? <InlineMessage message={formError} /> : null}

      <Card style={styles.form}>
        <TextField
          autoCapitalize="sentences"
          error={titleError}
          label="Title (optional)"
          maxLength={60}
          onChangeText={(value) => {
            setTitle(value);
            setTitleError(undefined);
          }}
          placeholder="e.g. Morning walks"
          value={title}
        />

        <View style={styles.fieldGroup}>
          <AppText variant="label">Activity</AppText>
          <SegmentedControl<ActivityChoice>
            accessibilityLabel="Goal activity type"
            disabled={isSaving}
            onChange={setActivityChoice}
            options={[
              { value: 'both', label: 'Both', icon: 'walk' },
              { value: 'walking', label: 'Walking' },
              { value: 'jogging', label: 'Jogging' },
            ]}
            value={activityChoice}
          />
        </View>

        <View style={styles.fieldGroup}>
          <AppText variant="label">Period</AppText>
          <SegmentedControl<GoalPeriod>
            accessibilityLabel="Goal period"
            disabled={isSaving}
            onChange={setPeriod}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
            ]}
            value={period}
          />
          <AppText muted variant="caption">
            {period === 'daily'
              ? 'Progress resets each local day.'
              : 'Progress covers the last 7 days.'}
          </AppText>
        </View>

        <TextField
          error={targetError}
          keyboardType="number-pad"
          label={`Target (minutes, max ${maxMinutes.toLocaleString()})`}
          onChangeText={(value) => {
            setTargetMinutes(value);
            setTargetError(undefined);
          }}
          value={targetMinutes}
        />

        <AppButton
          loading={isSaving}
          onPress={submit}
          title={isEditing ? 'Save changes' : 'Create goal'}
        />
        <AppButton
          disabled={isSaving}
          onPress={goBack}
          title="Cancel"
          variant="secondary"
        />
      </Card>

      <SectionHeader
        caption="Goals track active minutes from your saved activities only."
        title="How progress works"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  loading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
});
