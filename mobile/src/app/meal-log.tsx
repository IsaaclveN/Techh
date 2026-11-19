import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/client';
import { getErrorMessage } from '@/api/errors';
import type { HealthRecordPayload, HealthRecordResponse } from '@/api/types';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { InlineMessage } from '@/components/InlineMessage';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { StatusPill } from '@/components/StatusPill';
import { TextField } from '@/components/TextField';
import { formatDateForApi } from '@/utils/date';

type MealParseResult = {
  meal_type: string;
  items: string[];
  tags: string[];
  recommendation: string | null;
  raw: string;
};

const mealTypeIcon: Record<string, string> = {
  breakfast: 'weather-sunset',
  lunch: 'white-balance-sunny',
  dinner: 'weather-night',
  snack: 'cookie-outline',
  meal: 'silverware-fork-knife',
};

const EXAMPLES = [
  'almusal itlog at kanin, saging',
  'lunch manok adobo at kanin',
  'merienda burger and fries',
  'hapunan isda at gulay',
];

export default function MealLogScreen() {
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<MealParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const parseMutation = useMutation({
    mutationFn: async () =>
      (await api.post<{ data: MealParseResult }>('/diet/parse', { text: text.trim() }))
        .data.data,
    onSuccess: (result) => {
      setParsed(result);
      setError(null);
      setSaved(false);
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: HealthRecordPayload = {
        record_type: 'Diet check-in',
        record_date: formatDateForApi(new Date()),
        notes: parsed
          ? `${parsed.meal_type} — ${parsed.items.join(', ')}${
              parsed.tags.length > 0 ? ` [${parsed.tags.join(', ')}]` : ''
            }`
          : text.trim(),
      };

      return (await api.post<HealthRecordResponse>('/health-records', payload)).data.data;
    },
    onSuccess: () => {
      setSaved(true);
      void queryClient.invalidateQueries({ queryKey: ['healthRecords'] });
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  return (
    <Screen>
      <ScreenHeader
        subtitle="Log what you ate in your own words."
        title="Log a meal"
      />

      {error ? <InlineMessage message={error} tone="error" /> : null}
      {saved ? <InlineMessage message="Meal saved to your health records." tone="info" /> : null}

      <TextField
        label="What did you eat or drink?"
        multiline
        onChangeText={(value) => {
          setText(value);
          setParsed(null);
          setSaved(false);
        }}
        placeholder="e.g. almusal itlog at kanin, saging"
        value={text}
      />
      <View style={styles.exampleRow}>
        {EXAMPLES.map((example) => (
          <Pressable
            accessibilityLabel={`Use example: ${example}`}
            accessibilityRole="button"
            key={example}
            onPress={() => {
              setText(example);
              setParsed(null);
              setSaved(false);
            }}
            style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
          >
            <StatusPill label={example} tone="neutral" />
          </Pressable>
        ))}
      </View>
      <AppText muted variant="caption">
        Try: breakfast, lunch, dinner, merienda — or list foods like itlog,
        kanin, manok, saging, tubig
      </AppText>

      <View style={styles.actions}>
        <AppButton
          disabled={text.trim().length === 0 || parseMutation.isPending}
          icon="silverware-fork-knife"
          loading={parseMutation.isPending}
          onPress={() => parseMutation.mutate()}
          title="Check meal"
        />
        {parsed ? (
          <Card style={styles.resultCard}>
            <View style={styles.pillRow}>
              <StatusPill
                icon={(mealTypeIcon[parsed.meal_type] ?? 'silverware-fork-knife') as never}
                label={parsed.meal_type}
                tone="neutral"
              />
            </View>
            {parsed.items.length > 0 ? (
              <View>
                <SectionHeader title="Items" />
                {parsed.items.map((item, index) => (
                  <AppText key={`${item}-${index}`} variant="label">• {item}</AppText>
                ))}
              </View>
            ) : null}
            {parsed.tags.length > 0 ? (
              <View>
                <SectionHeader title="Tags" />
                <View style={styles.pillRow}>
                  {parsed.tags.map((tag) => (
                    <StatusPill key={tag} label={tag} tone="neutral" />
                  ))}
                </View>
              </View>
            ) : null}
            {parsed.recommendation ? (
              <InlineMessage message={parsed.recommendation} tone="info" />
            ) : null}
            <AppButton
              disabled={saveMutation.isPending || saved}
              icon="content-save-outline"
              loading={saveMutation.isPending}
              onPress={() => saveMutation.mutate()}
              title={saved ? 'Saved' : 'Save meal'}
            />
          </Card>
        ) : null}
        <AppButton
          onPress={() => router.push('/health-records')}
          title="View health records"
          variant="ghost"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 12 },
  exampleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  resultCard: { gap: 10 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
