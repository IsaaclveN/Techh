import { useRef, useState, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { profileRules } from '@/api/profileRules';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';
import { dateYearsAgo } from '@/utils/date';

type DatePickerFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  defaultDate?: Date;
};

type Parts = { month: string; day: string; year: string };

function toParts(value: string): Parts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  return match ? { month: match[2], day: match[3], year: match[1] } : { month: '', day: '', year: '' };
}

function toValue({ month, day, year }: Parts): string {
  return month.length === 2 && day.length === 2 && year.length === 4
    ? `${year}-${month}-${day}`
    : '';
}

export function DatePickerField({
  label,
  value,
  onChange,
  error,
  minimumDate: customMinimumDate,
  maximumDate: customMaximumDate,
}: DatePickerFieldProps) {
  const theme = useTheme();
  const minYear = (customMinimumDate ?? dateYearsAgo(profileRules.maxAge)).getFullYear();
  const maxYear = (customMaximumDate ?? dateYearsAgo(profileRules.minAge)).getFullYear();

  const [parts, setParts] = useState<Parts>(() => toParts(value));
  const [focused, setFocused] = useState<'month' | 'day' | 'year' | null>(null);
  const monthRef = useRef<ComponentRef<typeof TextInput>>(null);
  const dayRef = useRef<ComponentRef<typeof TextInput>>(null);
  const yearRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [lastSyncedValue, setLastSyncedValue] = useState(value);

  if (lastSyncedValue !== value && toValue(parts) !== value) {
    setLastSyncedValue(value);
    setParts(toParts(value));
  } else if (lastSyncedValue !== value) {
    setLastSyncedValue(value);
  }

  function update(part: keyof Parts, raw: string, max: number, nextRef?: RefObject<ComponentRef<typeof TextInput> | null>) {
    const digits = raw.replace(/\D/g, '');
    const next = { ...parts, [part]: digits };

    if (digits.length >= (part === 'year' ? 4 : 2)) {
      const clamped = String(Math.min(Math.max(Number(digits), 1), max));
      next[part] = clamped.padStart(part === 'year' ? 4 : 2, '0');
      nextRef?.current?.focus();
    } else {
      next[part] = digits;
    }

    setParts(next);
    const emitted = toValue(next);
    setLastSyncedValue(emitted);
    onChange(emitted);
  }

  function updateYear(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    const next = { ...parts, year: digits };

    if (digits.length === 4) {
      const year = Math.min(Math.max(Number(digits), minYear), maxYear);
      next.year = String(year);
    }

    setParts(next);
    const emitted = toValue(next);
    setLastSyncedValue(emitted);
    onChange(emitted);
  }

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.primary
      : theme.colors.border;

  function renderSegment(
    part: 'month' | 'day' | 'year',
    placeholder: string,
    ref: RefObject<ComponentRef<typeof TextInput> | null>,
  ) {
    return (
      <TextInput
        accessibilityLabel={`${label} ${placeholder.toLowerCase()}`}
        keyboardType="number-pad"
        maxLength={part === 'year' ? 4 : 2}
        onBlur={() => setFocused(null)}
        onFocus={() => setFocused(part)}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.placeholder}
        ref={ref}
        style={[styles.segment, { color: theme.colors.text }]}
        value={parts[part]}
        onChangeText={(text) =>
          part === 'year'
            ? updateYear(text)
            : update(part, text, part === 'month' ? 12 : 31, part === 'month' ? dayRef : yearRef)
        }
      />
    );
  }

  return (
    <View style={styles.container}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.row,
          {
            backgroundColor: theme.colors.surface,
            borderColor,
            borderRadius: theme.radii.md,
            borderWidth: focused || error ? 2 : 1,
          },
        ]}
      >
        {renderSegment('month', 'MM', monthRef)}
        <AppText muted style={styles.separator}>/</AppText>
        {renderSegment('day', 'DD', dayRef)}
        <AppText muted style={styles.separator}>/</AppText>
        {renderSegment('year', 'YYYY', yearRef)}
      </View>
      {error ? (
        <AppText accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 52,
    paddingHorizontal: 14,
  },
  segment: {
    minWidth: 0,
    flex: 1,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 16,
    minHeight: 50,
    textAlign: 'center',
  },
  separator: {
    fontSize: 16,
    paddingHorizontal: 4,
  },
});
