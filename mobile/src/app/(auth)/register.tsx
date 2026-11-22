import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getErrorMessage, getFieldErrors, type FieldErrors } from '@/api/errors';
import { profileRules } from '@/api/profileRules';
import { useAuth, type SignUpDetails } from '@/auth/AuthProvider';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { DatePickerField } from '@/components/DatePickerField';
import { InlineMessage } from '@/components/InlineMessage';
import { PasswordChecklist } from '@/components/PasswordChecklist';
import { PasswordField } from '@/components/PasswordField';
import { Screen } from '@/components/Screen';
import { SocialAuthButtons } from '@/components/SocialAuthButtons';
import { TextField } from '@/components/TextField';
import { useTheme } from '@/theme/useTheme';
import { ageFromDate, parseApiDate } from '@/utils/date';

type RegistrationForm = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  birth_date: string;
  height_cm: string;
  weight_kg: string;
  profile_consent: boolean;
};

type TextFormField = Exclude<keyof RegistrationForm, 'profile_consent'>;

const initialValues: RegistrationForm = {
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  birth_date: '',
  height_cm: '',
  weight_kg: '',
  profile_consent: false,
};

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const theme = useTheme();
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateTextField(field: TextFormField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};

    if (!values.name.trim()) {
      errors.name = 'Name is required.';
    } else if (values.name.trim().length > 255) {
      errors.name = 'Name must be 255 characters or fewer.';
    }

    if (!values.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      errors.email = 'Enter a valid email address.';
    } else if (!values.email.trim().toLowerCase().endsWith('@gmail.com')) {
      errors.email = 'Use a valid @gmail.com address.';
    } else if (values.email.trim().length > 255) {
      errors.email = 'Email must be 255 characters or fewer.';
    }

    if (
      values.password.length < 8 ||
      !/[a-z]/.test(values.password) ||
      !/[A-Z]/.test(values.password) ||
      !/\d/.test(values.password) ||
      !/[^A-Za-z0-9]/.test(values.password)
    ) {
      errors.password =
        'Use at least 8 characters with uppercase, lowercase, number, and symbol.';
    }

    if (values.password_confirmation !== values.password) {
      errors.password_confirmation = 'Passwords do not match.';
    }

    if (!values.birth_date) {
      errors.birth_date = 'Birth date is required.';
    } else {
      const age = ageFromDate(parseApiDate(values.birth_date));

      if (age < profileRules.minAge) {
        errors.birth_date = `You must be at least ${profileRules.minAge} years old.`;
      } else if (age > profileRules.maxAge) {
        errors.birth_date = `Age must be ${profileRules.maxAge} years or younger.`;
      }
    }

    const height = Number(values.height_cm);
    if (!values.height_cm || Number.isNaN(height)) {
      errors.height_cm = 'Height is required.';
    } else if (
      height < profileRules.heightCm.min ||
      height > profileRules.heightCm.max
    ) {
      errors.height_cm = `Height must be ${profileRules.heightCm.min}–${profileRules.heightCm.max} cm.`;
    }

    const weight = Number(values.weight_kg);
    if (!values.weight_kg || Number.isNaN(weight)) {
      errors.weight_kg = 'Weight is required.';
    } else if (
      weight < profileRules.weightKg.min ||
      weight > profileRules.weightKg.max
    ) {
      errors.weight_kg = `Weight must be ${profileRules.weightKg.min}–${profileRules.weightKg.max} kg.`;
    }

    if (!values.profile_consent) {
      errors.profile_consent = 'Consent is required to create an account.';
    }

    return errors;
  }

  async function handleSubmit() {
    const errors = validate();
    setFieldErrors(errors);
    setFormError(null);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    const details: SignUpDetails = {
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      password_confirmation: values.password_confirmation,
      birth_date: values.birth_date,
      height_cm: Number(values.height_cm),
      weight_kg: Number(values.weight_kg),
      profile_consent: true,
    };

    try {
      const requiresVerification = await signUp(details);
      if (requiresVerification) {
        router.replace('/verify');
      }
    } catch (error) {
      const serverErrors = getFieldErrors(error);
      setFieldErrors(serverErrors);
      setFormError(
        Object.keys(serverErrors).length === 0 ? getErrorMessage(error) : null,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <AuthHeader
        subtitle="Set up your private HealthSync profile."
        title="Create account"
      />
      {formError ? <InlineMessage message={formError} /> : null}
      <TextField
        autoComplete="name"
        error={fieldErrors.name}
        icon="account-outline"
        label="Name"
        onChangeText={(value) => updateTextField('name', value)}
        value={values.name}
      />
      <TextField
        autoCapitalize="none"
        autoComplete="email"
        error={fieldErrors.email}
        keyboardType="email-address"
        icon="email-outline"
        hint="Use your @gmail.com address."
        label="Gmail address"
        onChangeText={(value) => updateTextField('email', value)}
        value={values.email}
      />
      <PasswordField
        autoComplete="new-password"
        error={fieldErrors.password}
        icon="lock-outline"
        label="Password"
        onChangeText={(value) => updateTextField('password', value)}
        value={values.password}
      />
      <PasswordField
        autoComplete="new-password"
        error={fieldErrors.password_confirmation}
        icon="lock-check-outline"
        label="Confirm password"
        onChangeText={(value) =>
          updateTextField('password_confirmation', value)
        }
        value={values.password_confirmation}
      />
      <PasswordChecklist
        confirmation={values.password_confirmation}
        password={values.password}
      />
      <DatePickerField
        error={fieldErrors.birth_date}
        label="Birth date"
        onChange={(value) => updateTextField('birth_date', value)}
        value={values.birth_date}
      />
      <TextField
        error={fieldErrors.height_cm}
        keyboardType="decimal-pad"
        icon="human-male-height"
        label="Height (cm)"
        onChangeText={(value) => updateTextField('height_cm', value)}
        value={values.height_cm}
      />
      <TextField
        error={fieldErrors.weight_kg}
        keyboardType="decimal-pad"
        icon="weight-kilogram"
        label="Weight (kg)"
        onChangeText={(value) => updateTextField('weight_kg', value)}
        value={values.weight_kg}
      />
      <AppText muted variant="label">
        Age, height and weight help personalize suggestions. They are private
        and never shown on your public profile.
      </AppText>
      <Pressable
        accessibilityLabel="I consent to storing my private health profile"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: values.profile_consent }}
        onPress={() => {
          setValues((current) => ({
            ...current,
            profile_consent: !current.profile_consent,
          }));
          setFormError(null);
          setFieldErrors((current) => {
            const next = { ...current };
            delete next.profile_consent;
            return next;
          });
        }}
        style={styles.consentRow}
      >
        <View
          style={[
            styles.checkbox,
            {
              backgroundColor: values.profile_consent
                ? theme.colors.primary
                : theme.colors.surface,
              borderColor: fieldErrors.profile_consent
                ? theme.colors.danger
                : values.profile_consent
                  ? theme.colors.primary
                  : theme.colors.muted,
              borderRadius: theme.radii.sm,
            },
          ]}
        >
          {values.profile_consent ? (
            <AppText style={{ color: theme.colors.onPrimary, fontWeight: '700' }}>
              ✓
            </AppText>
          ) : null}
        </View>
        <AppText style={styles.consentText}>
          I agree to store my private health profile information.
        </AppText>
      </Pressable>
      {fieldErrors.profile_consent ? (
        <AppText accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {fieldErrors.profile_consent}
        </AppText>
      ) : null}
      <AppButton
        loading={isSubmitting}
        onPress={handleSubmit}
        size="lg"
        title="Create account"
      />
      <SocialAuthButtons />
      <View style={styles.footer}>
        <AppText muted>Already have an account?</AppText>
        <Link href="/(auth)/login" asChild>
          <Pressable accessibilityRole="link" style={styles.link}>
            <AppText style={{ color: theme.colors.primaryText, fontWeight: '700' }}>
              Sign in
            </AppText>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  consentRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 48,
  },
  checkbox: {
    alignItems: 'center',
    borderWidth: 2,
    height: 26,
    justifyContent: 'center',
    width: 26,
  },
  consentText: {
    flex: 1,
  },
  footer: {
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  link: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
  },
});
