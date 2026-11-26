import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { Modal, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { api } from '@/api/client';
import {
  getErrorMessage,
  getFieldErrors,
  type FieldErrors,
} from '@/api/errors';
import type { MobileUser, ProfileResponse } from '@/api/types';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ErrorState } from '@/components/ErrorState';
import {
  getReminderTime,
  isReminderEnabled,
  setReminderEnabled,
  setReminderTime,
  type ReminderTime,
} from '@/notifications/reminders';
import { InlineMessage } from '@/components/InlineMessage';
import { DatePickerField } from '@/components/DatePickerField';
import { LoadingScreen } from '@/components/LoadingScreen';
import { PasswordField } from '@/components/PasswordField';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { TextField } from '@/components/TextField';
import { useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/useTheme';
import { parseApiDate } from '@/utils/date';

type ProfileForm = {
  name: string;
  email: string;
  birth_date: string;
  height_cm: string;
  weight_kg: string;
};

type ProfileFormField = keyof ProfileForm;

function createProfileForm(profile: MobileUser): ProfileForm {
  return {
    name: profile.name,
    email: profile.email,
    birth_date: profile.birth_date ?? '',
    height_cm: profile.height_cm?.toString() ?? '',
    weight_kg: profile.weight_kg?.toString() ?? '',
  };
}

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

function ProfileDetail({
  icon,
  label,
  value,
  isLast = false,
}: {
  icon: IconName;
  label: string;
  value: string;
  isLast?: boolean;
}) {
  const theme = useTheme();

  return (
    <View
      accessibilityLabel={`${label}: ${value}`}
      accessible
      style={[
        styles.detailRow,
        isLast
          ? null
          : {
              borderBottomColor: theme.colors.border,
              borderBottomWidth: StyleSheet.hairlineWidth,
            },
      ]}
    >
      <MaterialCommunityIcons color={theme.colors.primaryText} name={icon} size={22} />
      <AppText muted style={styles.detailLabel}>
        {label}
      </AppText>
      <AppText style={styles.detailValue}>{value}</AppText>
    </View>
  );
}

function MenuRow({
  danger = false,
  icon,
  label,
  onPress,
}: {
  danger?: boolean;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const tint = danger ? theme.colors.danger : theme.colors.primaryText;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, { opacity: pressed ? 0.6 : 1 }]}
    >
      <View
        style={[
          styles.menuIcon,
          { backgroundColor: danger ? theme.colors.dangerSurface : theme.colors.primarySurface },
        ]}
      >
        <MaterialCommunityIcons color={tint} name={icon} size={18} />
      </View>
      <AppText style={{ color: danger ? theme.colors.danger : theme.colors.text, flex: 1, fontWeight: '600' }}>
        {label}
      </AppText>
      <MaterialCommunityIcons color={theme.colors.muted} name="chevron-right" size={20} />
    </Pressable>
  );
}

function MenuDivider() {
  const theme = useTheme();

  return <View style={[styles.menuDivider, { backgroundColor: theme.colors.border }]} />;
}

function reminderTimeToDate(time: ReminderTime): Date {
  const date = new Date();
  date.setHours(time.hour, time.minute, 0, 0);

  return date;
}

function formatReminderTime(time: ReminderTime): string {
  const period = time.hour >= 12 ? 'PM' : 'AM';
  const hour12 = time.hour % 12 === 0 ? 12 : time.hour % 12;

  return `${hour12}:${String(time.minute).padStart(2, '0')} ${period}`;
}

export default function ProfileScreen() {
  const queryClient = useQueryClient();
  const { deleteAccount, signOut, token, updateUser } = useAuth();
  const theme = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<ProfileForm>({
    name: '',
    email: '',
    birth_date: '',
    height_cm: '',
    weight_kg: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletePasswordError, setDeletePasswordError] = useState<string>();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [passwordDialogVisible, setPasswordDialogVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<FieldErrors>({});
  const [passwordFormError, setPasswordFormError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [reminderEnabled, setReminderEnabledState] = useState(false);
  const [reminderTime, setReminderTimeState] = useState<ReminderTime>({
    hour: 18,
    minute: 0,
  });
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [iosTime, setIosTime] = useState(() => reminderTimeToDate(reminderTime));

  useEffect(() => {
    void isReminderEnabled().then(setReminderEnabledState).catch(() => undefined);
    void getReminderTime().then(setReminderTimeState).catch(() => undefined);
  }, []);

  function openReminderTimePicker() {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: reminderTimeToDate(reminderTime),
        mode: 'time',
        onValueChange: (_event, date) => {
          if (date) {
            saveReminderTime({ hour: date.getHours(), minute: date.getMinutes() });
          }
        },
      });

      return;
    }

    setIosTime(reminderTimeToDate(reminderTime));
    setTimePickerVisible(true);
  }

  function saveReminderTime(time: ReminderTime) {
    setReminderTimeState(time);
    setTimePickerVisible(false);
    void setReminderTime(time).catch(() => undefined);
  }

  const profileQuery = useQuery({
    queryKey: ['mobileProfile'],
    queryFn: async () => {
      const response = await api.get<ProfileResponse>('/mobile/profile');

      return response.data.data;
    },
    enabled: token !== null,
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const response = await api.patch<ProfileResponse>('/mobile/profile', {
        name: form.name.trim(),
        email: form.email.trim(),
        birth_date: form.birth_date,
        height_cm: Number(form.height_cm),
        weight_kg: Number(form.weight_kg),
      });

      return response.data.data;
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(['mobileProfile'], profile);
      updateUser(profile);
      setFieldErrors({});
      setFormError(null);
      setIsEditing(false);
    },
    onError: (error: unknown) => {
      const errors = getFieldErrors(error);
      setFieldErrors(errors);
      setFormError(
        Object.keys(errors).length === 0 ? getErrorMessage(error) : null,
      );
    },
  });

  function updateFormField(field: ProfileFormField, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  function beginEditing(profile: MobileUser) {
    setForm(createProfileForm(profile));
    setFieldErrors({});
    setFormError(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    setFieldErrors({});
    setFormError(null);
    setIsEditing(false);
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    await signOut();
    setIsSigningOut(false);
  }

  function openDeleteDialog() {
    setDeletePassword('');
    setDeletePasswordError(undefined);
    setDeleteError(null);
    setDeleteDialogVisible(true);
  }

  function closeDeleteDialog() {
    setDeleteDialogVisible(false);
    setDeletePassword('');
    setDeletePasswordError(undefined);
    setDeleteError(null);
  }

  async function handleDeleteAccount() {
    setIsDeleting(true);
    setDeletePasswordError(undefined);
    setDeleteError(null);

    try {
      await deleteAccount(deletePassword);
    } catch (error) {
      const errors = getFieldErrors(error);
      setDeletePasswordError(errors.password);
      setDeleteError(
        errors.password ? null : getErrorMessage(error),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  function openPasswordDialog() {
    setCurrentPassword('');
    setNewPassword('');
    setNewPasswordConfirm('');
    setPasswordErrors({});
    setPasswordFormError(null);
    setPasswordDialogVisible(true);
  }

  function closePasswordDialog() {
    setPasswordDialogVisible(false);
  }

  async function handleChangePassword() {
    if (newPassword !== newPasswordConfirm) {
      setPasswordFormError('New passwords do not match.');
      return;
    }

    setIsChangingPassword(true);
    setPasswordErrors({});
    setPasswordFormError(null);

    try {
      const response = await api.patch<{ message: string }>('/mobile/password', {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: newPasswordConfirm,
      });
      setPasswordDialogVisible(false);
      setPasswordNotice(response.data.message);
    } catch (error) {
      const errors = getFieldErrors(error);
      setPasswordErrors(errors);
      setPasswordFormError(
        Object.keys(errors).length === 0 ? getErrorMessage(error) : null,
      );
    } finally {
      setIsChangingPassword(false);
    }
  }

  if (profileQuery.isLoading) {
    return <LoadingScreen label="Loading your private profile…" />;
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <ErrorState
          isRetrying={profileQuery.isFetching}
          message={getErrorMessage(profileQuery.error)}
          onRetry={() => void profileQuery.refetch()}
        />
        <AppButton
          loading={isSigningOut}
          onPress={() => void handleSignOut()}
          title="Log out"
          variant="secondary"
        />
      </Screen>
    );
  }

  const profile = profileQuery.data;
  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <Screen>
      <ScreenHeader title="Profile" />
      {formError ? <InlineMessage message={formError} /> : null}

      {isEditing ? (
        <Card style={styles.form}>
          <SectionHeader title="Edit your details" />
          <TextField
            autoComplete="name"
            error={fieldErrors.name}
            label="Name"
            onChangeText={(value) => updateFormField('name', value)}
            value={form.name}
          />
          <TextField
            autoCapitalize="none"
            autoComplete="email"
            error={fieldErrors.email}
            keyboardType="email-address"
            label="Email"
            onChangeText={(value) => updateFormField('email', value)}
            value={form.email}
          />
          <DatePickerField
            error={fieldErrors.birth_date}
            label="Birth date"
            onChange={(value) => updateFormField('birth_date', value)}
            value={form.birth_date}
          />
          <TextField
            error={fieldErrors.height_cm}
            keyboardType="decimal-pad"
            label="Height (cm)"
            onChangeText={(value) => updateFormField('height_cm', value)}
            value={form.height_cm}
          />
          <TextField
            error={fieldErrors.weight_kg}
            keyboardType="decimal-pad"
            label="Weight (kg)"
            onChangeText={(value) => updateFormField('weight_kg', value)}
            value={form.weight_kg}
          />
          <AppButton
            loading={updateMutation.isPending}
            onPress={() => updateMutation.mutate()}
            title="Save changes"
          />
          <AppButton
            onPress={cancelEditing}
            title="Cancel"
            variant="secondary"
          />
        </Card>
      ) : (
        <>
          <Card>
            <View style={styles.identity}>
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: theme.colors.primary },
                ]}
              >
                <AppText
                  style={{ color: theme.colors.onPrimary, fontWeight: '700' }}
                  variant="title"
                >
                  {initials || '?'}
                </AppText>
              </View>
              <View style={styles.identityText}>
                <AppText variant="subtitle">{profile.name}</AppText>
                <AppText muted>{profile.email}</AppText>
              </View>
            </View>
          </Card>

          <View style={styles.section}>
            <SectionHeader title="Your details" />
            <Card style={styles.detailsCard}>
              <ProfileDetail
                icon="cake-variant-outline"
                label="Birth date"
                value={
                  profile.birth_date
                    ? parseApiDate(profile.birth_date).toLocaleDateString()
                    : 'Not provided'
                }
              />
              <ProfileDetail
                icon="account-clock-outline"
                label="Age"
                value={
                  profile.age === null || profile.age === undefined
                    ? 'Not available'
                    : `${profile.age} years`
                }
              />
              <ProfileDetail
                icon="human-male-height"
                label="Height"
                value={
                  profile.height_cm === null || profile.height_cm === undefined
                    ? 'Not provided'
                    : `${profile.height_cm} cm`
                }
              />
              <ProfileDetail
                icon="weight-kilogram"
                label="Weight"
                value={
                  profile.weight_kg === null || profile.weight_kg === undefined
                    ? 'Not provided'
                    : `${profile.weight_kg} kg`
                }
              />
              <ProfileDetail
                icon="shield-account-outline"
                isLast
                label="Age group"
                value={profile.is_minor ? 'Minor account' : 'Adult account'}
              />
            </Card>
            <Card style={styles.menuCard}>
              <MenuRow
                icon="pencil-outline"
                label="Edit profile"
                onPress={() => beginEditing(profile)}
              />
              <MenuDivider />
              <MenuRow
                icon="clipboard-pulse-outline"
                label="Health records"
                onPress={() => router.push('/health-records')}
              />
              <MenuDivider />
              <MenuRow
                icon="food-apple-outline"
                label="Log a meal"
                onPress={() => router.push({ pathname: '/meal-log' } as never)}
              />
              <MenuDivider />
              <View style={styles.reminderRow}>
                <MaterialCommunityIcons
                  color={theme.colors.primaryText}
                  name="bell-ring-outline"
                  size={22}
                />
                <View style={styles.reminderLabel}>
                  <AppText variant="label">Workout alarm</AppText>
                  <AppText muted variant="caption">
                    Rings at your set time on days you have not moved yet.
                  </AppText>
                </View>
                <Switch
                  accessibilityLabel="Workout alarm"
                  onValueChange={(value) => {
                    void (async () => {
                      const saved = await setReminderEnabled(value);
                      setReminderEnabledState(value && saved);
                    })();
                  }}
                  value={reminderEnabled}
                />
              </View>
              <MenuDivider />
              <MenuRow
                icon="clock-outline"
                label={`Alarm time — ${formatReminderTime(reminderTime)}`}
                onPress={openReminderTimePicker}
              />
              <MenuDivider />
              <MenuRow
                icon="school-outline"
                label="App tutorial"
                onPress={() => router.push({ pathname: '/onboarding', params: { replay: '1' } })}
              />
            </Card>
          </View>
        </>
      )}

      <Card tone="muted">
        <View style={styles.privacyRow}>
          <MaterialCommunityIcons
            color={theme.colors.primaryText}
            name="shield-lock-outline"
            size={24}
          />
          <View style={styles.privacyText}>
            <AppText variant="label">Private by default</AppText>
            <AppText muted variant="label">
              Your age, height, weight, and saved activities are only visible to
              you.
            </AppText>
          </View>
        </View>
      </Card>

      <View style={styles.accountActions}>
        {passwordNotice ? <InlineMessage message={passwordNotice} tone="info" /> : null}
        <Card style={styles.menuCard}>
          <MenuRow
            icon="lock-reset"
            label="Change password"
            onPress={openPasswordDialog}
          />
          <MenuDivider />
          <MenuRow
            icon="logout"
            label={isSigningOut ? 'Logging out…' : 'Log out'}
            onPress={() => void handleSignOut()}
          />
          <MenuDivider />
          <MenuRow
            danger
            icon="delete-outline"
            label="Delete account"
            onPress={openDeleteDialog}
          />
        </Card>
      </View>

      {Platform.OS === 'ios' ? (
        <Modal
          animationType="fade"
          onRequestClose={() => setTimePickerVisible(false)}
          transparent
          visible={timePickerVisible}
        >
          <View
            style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}
          >
            <Card style={styles.modalCard}>
              <AppText variant="subtitle">Reminder time</AppText>
              <DateTimePicker
                display="spinner"
                mode="time"
                onValueChange={(_event, date) => {
                  if (date) {
                    setIosTime(date);
                  }
                }}
                value={iosTime}
              />
              <AppButton
                onPress={() =>
                  saveReminderTime({ hour: iosTime.getHours(), minute: iosTime.getMinutes() })
                }
                title="Done"
              />
              <AppButton
                onPress={() => setTimePickerVisible(false)}
                title="Cancel"
                variant="secondary"
              />
            </Card>
          </View>
        </Modal>
      ) : null}

      <Modal
        animationType="fade"
        onRequestClose={closeDeleteDialog}
        transparent
        visible={deleteDialogVisible}
      >
        <View
          style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}
        >
          <Card style={styles.modalCard}>
            <AppText variant="subtitle">Delete account?</AppText>
            <AppText muted>
              This permanently deletes your account and all saved data. Enter
              your password to confirm.
            </AppText>
            {deleteError ? <InlineMessage message={deleteError} /> : null}
            <PasswordField
              autoComplete="current-password"
              error={deletePasswordError}
              label="Password"
              onChangeText={(value) => {
                setDeletePassword(value);
                setDeletePasswordError(undefined);
                setDeleteError(null);
              }}
              value={deletePassword}
            />
            <AppButton
              disabled={!deletePassword}
              loading={isDeleting}
              onPress={() => void handleDeleteAccount()}
              title="Delete account"
              variant="danger"
            />
            <AppButton
              disabled={isDeleting}
              onPress={closeDeleteDialog}
              title="Cancel"
              variant="secondary"
            />
          </Card>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={closePasswordDialog}
        transparent
        visible={passwordDialogVisible}
      >
        <View
          style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}
        >
          <Card style={styles.modalCard}>
            <AppText variant="subtitle">Change password</AppText>
            <AppText muted>
              Enter your current password, then choose a new one. Other devices
              will be signed out.
            </AppText>
            {passwordFormError ? (
              <InlineMessage message={passwordFormError} />
            ) : null}
            <PasswordField
              autoComplete="current-password"
              error={passwordErrors.current_password}
              label="Current password"
              onChangeText={setCurrentPassword}
              value={currentPassword}
            />
            <PasswordField
              autoComplete="new-password"
              error={passwordErrors.password}
              label="New password"
              onChangeText={setNewPassword}
              value={newPassword}
            />
            <PasswordField
              autoComplete="new-password"
              error={passwordErrors.password}
              label="Confirm new password"
              onChangeText={setNewPasswordConfirm}
              value={newPasswordConfirm}
            />
            <AppText muted variant="caption">
              Use at least 8 characters with uppercase, lowercase, number, and symbol.
            </AppText>
            <AppButton
              disabled={!currentPassword || !newPassword}
              loading={isChangingPassword}
              onPress={() => void handleChangePassword()}
              title="Update password"
            />
            <AppButton
              disabled={isChangingPassword}
              onPress={closePasswordDialog}
              title="Cancel"
              variant="secondary"
            />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  section: {
    gap: 10,
  },
  identity: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
  },
  avatar: {
    alignItems: 'center',
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  detailsCard: {
    gap: 0,
    paddingVertical: 4,
  },
  detailRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 56,
  },
  detailLabel: {
    flex: 1,
  },
  detailValue: {
    fontWeight: '600',
  },
  privacyRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  privacyText: {
    flex: 1,
    gap: 2,
  },
  reminderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 4,
  },
  reminderLabel: {
    flex: 1,
    gap: 2,
  },
  accountActions: {
    gap: 12,
  },
  menuCard: {
    gap: 0,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 48,
  },
  menuIcon: {
    alignItems: 'center',
    borderRadius: 17,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  menuRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 44,
    paddingVertical: 8,
  },
  modalBackdrop: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    gap: 14,
    maxWidth: 480,
    padding: 20,
    width: '100%',
  },
});
