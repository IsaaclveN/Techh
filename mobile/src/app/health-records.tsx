import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import { getErrorMessage, getFieldErrors } from '@/api/errors';
import type {
  HealthRecordEntry,
  HealthRecordPayload,
  HealthRecordResponse,
  HealthRecordsResponse,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { DatePickerField } from '@/components/DatePickerField';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { InlineMessage } from '@/components/InlineMessage';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useTheme } from '@/theme/useTheme';
import { dateYearsAgo, formatDateForApi, parseApiDate } from '@/utils/date';

type RecordForm = {
  record_type: string;
  record_date: string;
  notes: string;
};

const EMPTY_FORM: RecordForm = {
  record_type: '',
  record_date: '',
  notes: '',
};

export default function HealthRecordsScreen() {
  const theme = useTheme();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<RecordForm>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const recordsQuery = useQuery({
    queryKey: ['healthRecords'],
    queryFn: async () => {
      const response = await api.get<HealthRecordsResponse>('/health-records');

      return response.data.data;
    },
    enabled: token !== null,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: HealthRecordPayload) => {
      if (editingId === 'new') {
        const response = await api.post<HealthRecordResponse>('/health-records', payload);

        return response.data.data;
      }

      const response = await api.patch<HealthRecordResponse>(
        `/health-records/${editingId}`,
        payload,
      );

      return response.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['healthRecords'] });
      closeForm();
    },
    onError: (error: unknown) => {
      const errors = getFieldErrors(error);
      setFieldErrors(errors);
      setFormError(
        Object.keys(errors).length === 0 ? getErrorMessage(error) : null,
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/health-records/${id}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['healthRecords'] });
    },
  });

  const records = recordsQuery.data ?? [];
  const isSaving = saveMutation.isPending;

  function openCreateForm() {
    setForm({
      ...EMPTY_FORM,
      record_date: formatDateForApi(new Date()),
    });
    setFieldErrors({});
    setFormError(null);
    setEditingId('new');
  }

  function openEditForm(record: HealthRecordEntry) {
    setForm({
      record_type: record.record_type,
      record_date: record.record_date,
      notes: record.notes ?? '',
    });
    setFieldErrors({});
    setFormError(null);
    setEditingId(record.id);
  }

  function closeForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
  }

  function updateField(field: keyof RecordForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  function submit() {
    const recordType = form.record_type.trim();

    if (!recordType) {
      setFieldErrors({ record_type: 'Enter a record type.' });
      return;
    }

    if (!form.record_date) {
      setFieldErrors({ record_date: 'Choose a date.' });
      return;
    }

    saveMutation.mutate({
      record_type: recordType,
      record_date: form.record_date,
      notes: form.notes.trim() || null,
    });
  }

  function confirmDelete(record: HealthRecordEntry) {
    Alert.alert(
      'Delete record?',
      `This permanently removes the "${record.record_type}" record.`,
      [
        { style: 'cancel', text: 'Cancel' },
        {
          onPress: () => deleteMutation.mutate(record.id),
          style: 'destructive',
          text: 'Delete',
        },
      ],
    );
  }

  return (
    <Screen
      onRefresh={() => void recordsQuery.refetch()}
      refreshing={recordsQuery.isRefetching}
    >
      <ScreenHeader
        subtitle="Self-reported measurements you keep for yourself."
        title="Health records"
      />

      {deleteMutation.isError ? (
        <InlineMessage message={getErrorMessage(deleteMutation.error)} />
      ) : null}

      {editingId === null ? (
        <AppButton
          icon="plus"
          onPress={openCreateForm}
          title="Add record"
        />
      ) : (
        <Card style={styles.form}>
          <AppText variant="subtitle">
            {editingId === 'new' ? 'New health record' : 'Edit health record'}
          </AppText>
          {formError ? <InlineMessage message={formError} /> : null}
          <TextField
            autoCapitalize="sentences"
            error={fieldErrors.record_type}
            label="Record type"
            maxLength={255}
            onChangeText={(value) => updateField('record_type', value)}
            placeholder="e.g. Weight, Blood pressure, Sleep"
            value={form.record_type}
          />
          <DatePickerField
            defaultDate={new Date()}
            error={fieldErrors.record_date}
            label="Date"
            maximumDate={new Date()}
            minimumDate={dateYearsAgo(5)}
            onChange={(value) => updateField('record_date', value)}
            value={form.record_date}
          />
          <TextField
            autoCapitalize="sentences"
            error={fieldErrors.notes}
            label="Notes (optional)"
            multiline
            onChangeText={(value) => updateField('notes', value)}
            placeholder="e.g. 62 kg in the morning"
            value={form.notes}
          />
          <AppButton
            loading={isSaving}
            onPress={submit}
            title={editingId === 'new' ? 'Add record' : 'Save changes'}
          />
          <AppButton
            disabled={isSaving}
            onPress={closeForm}
            title="Cancel"
            variant="secondary"
          />
        </Card>
      )}

      {recordsQuery.isPending ? (
        <Card>
          <View style={styles.loading}>
            <ActivityIndicator color={theme.colors.primary} />
            <AppText muted>Loading your records…</AppText>
          </View>
        </Card>
      ) : recordsQuery.isError ? (
        <ErrorState
          isRetrying={recordsQuery.isFetching}
          message={getErrorMessage(recordsQuery.error)}
          onRetry={() => void recordsQuery.refetch()}
        />
      ) : records.length === 0 ? (
        <Card>
          <EmptyState
            actionTitle="Add record"
            description="Keep simple notes about measurements such as weight, blood pressure, or sleep."
            icon="clipboard-pulse-outline"
            onAction={openCreateForm}
            title="No health records yet"
          />
        </Card>
      ) : (
        records.map((record) => (
          <Card key={record.id}>
            <View style={styles.recordRow}>
              <View style={styles.recordInfo}>
                <AppText variant="subtitle">{record.record_type}</AppText>
                <AppText muted>
                  {parseApiDate(record.record_date).toLocaleDateString()}
                </AppText>
                {record.notes ? <AppText>{record.notes}</AppText> : null}
              </View>
              <View style={styles.recordActions}>
                <AppButton
                  disabled={deleteMutation.isPending}
                  onPress={() => openEditForm(record)}
                  title="Edit"
                  variant="secondary"
                />
                <AppButton
                  disabled={deleteMutation.isPending}
                  onPress={() => confirmDelete(record)}
                  title="Delete"
                  variant="danger"
                />
              </View>
            </View>
          </Card>
        ))
      )}

      <AppText muted variant="caption">
        Health records are self-reported notes visible only to you. They are not
        medical measurements or diagnoses.
      </AppText>

      <AppButton onPress={() => router.back()} title="Back" variant="ghost" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 14,
  },
  loading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  recordRow: {
    gap: 12,
  },
  recordInfo: {
    gap: 4,
  },
  recordActions: {
    flexDirection: 'row',
    gap: 8,
  },
});
