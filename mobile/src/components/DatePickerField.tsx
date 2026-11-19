import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';
import { profileRules } from '@/api/profileRules';
import { formatDateForApi, parseApiDate, dateYearsAgo } from '@/utils/date';

type DatePickerFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  defaultDate?: Date;
};

export function DatePickerField({
  label,
  value,
  onChange,
  error,
  minimumDate: customMinimumDate,
  maximumDate: customMaximumDate,
  defaultDate,
}: DatePickerFieldProps) {
  const theme = useTheme();
  const minimumDate = customMinimumDate ?? dateYearsAgo(profileRules.maxAge);
  const maximumDate = customMaximumDate ?? dateYearsAgo(profileRules.minAge);
  const fallbackDate = defaultDate ?? dateYearsAgo(30);
  const rawDate = value ? parseApiDate(value) : fallbackDate;
  const selectedDate = new Date(
    Math.min(maximumDate.getTime(), Math.max(minimumDate.getTime(), rawDate.getTime())),
  );
  const [iosPickerVisible, setIosPickerVisible] = useState(false);
  const [iosDate, setIosDate] = useState(selectedDate);

  function openPicker() {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: selectedDate,
        mode: 'date',
        minimumDate,
        maximumDate,
        onValueChange: (_event, date) => {
          if (date) {
            onChange(formatDateForApi(date));
          }
        },
      });

      return;
    }

    setIosDate(selectedDate);
    setIosPickerVisible(true);
  }

  function saveIosDate() {
    onChange(formatDateForApi(iosDate));
    setIosPickerVisible(false);
  }

  return (
    <View style={styles.container}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityLabel={value ? `${label}: ${value}` : `Choose ${label.toLowerCase()}`}
        accessibilityRole="button"
        onPress={openPicker}
        style={({ pressed }) => [
          styles.dateButton,
          {
            backgroundColor: theme.colors.surface,
            borderColor: error ? theme.colors.danger : theme.colors.border,
            borderRadius: theme.radii.md,
            opacity: pressed ? 0.82 : 1,
          },
        ]}
      >
        <AppText muted={!value}>
          {value ? selectedDate.toLocaleDateString() : 'Select date'}
        </AppText>
        <MaterialCommunityIcons
          color={theme.colors.muted}
          name="calendar-month-outline"
          size={22}
        />
      </Pressable>
      {error ? (
        <AppText accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {error}
        </AppText>
      ) : null}
      {Platform.OS === 'ios' ? (
        <Modal
          animationType="fade"
          onRequestClose={() => setIosPickerVisible(false)}
          transparent
          visible={iosPickerVisible}
        >
          <View
            style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}
          >
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.radii.lg,
                },
              ]}
            >
              <DateTimePicker
                display="spinner"
                maximumDate={maximumDate}
                minimumDate={minimumDate}
                mode="date"
                onValueChange={(_event, date) => {
                  setIosDate(date);
                }}
                value={iosDate}
              />
              <AppButton title="Done" onPress={saveIosDate} />
              <AppButton
                title="Cancel"
                onPress={() => setIosPickerVisible(false)}
                variant="secondary"
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  dateButton: {
    alignItems: 'center',
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: 14,
  },
  modalBackdrop: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    gap: 12,
    padding: 20,
    width: '100%',
  },
});
