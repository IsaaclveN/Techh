import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import { getErrorMessage, getFieldErrors, type FieldErrors } from '@/api/errors';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { InlineMessage } from '@/components/InlineMessage';
import { PasswordField } from '@/components/PasswordField';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useTheme } from '@/theme/useTheme';

const RESEND_COOLDOWN_SECONDS = 60;

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }

    const timer = setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  async function requestCode() {
    setIsSubmitting(true);
    setFormError(null);
    setNotice(null);

    try {
      const response = await api.post<{ message: string }>('/mobile/password/forgot', {
        email: email.trim(),
      });
      setStep('code');
      setNotice(response.data.message);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      const errors = getFieldErrors(error);
      setFieldErrors(errors);
      setFormError(Object.keys(errors).length === 0 ? getErrorMessage(error) : null);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleReset() {
    if (password !== passwordConfirmation) {
      setFormError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      await api.post('/mobile/password/reset', {
        email: email.trim(),
        code,
        password,
        password_confirmation: passwordConfirmation,
      });
      router.replace('/(auth)/login');
    } catch (error) {
      const errors = getFieldErrors(error);
      setFieldErrors(errors);
      setFormError(Object.keys(errors).length === 0 ? getErrorMessage(error) : null);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <AuthHeader
        subtitle={
          step === 'email'
            ? 'Enter your Gmail to receive a reset code.'
            : `We sent a 6-digit code to ${email.trim()}.`
        }
        title={step === 'email' ? 'Forgot password' : 'Reset password'}
      />
      {formError ? <InlineMessage message={formError} /> : null}
      {notice ? <InlineMessage message={notice} tone="info" /> : null}

      {step === 'email' ? (
        <View style={styles.form}>
          <TextField
            autoCapitalize="none"
            autoComplete="email"
            error={fieldErrors.email}
            icon="email-outline"
            keyboardType="email-address"
            label="Email"
            onChangeText={(value) => {
              setEmail(value);
              setFieldErrors((current) => {
                const next = { ...current };
                delete next.email;
                return next;
              });
              setFormError(null);
            }}
            value={email}
          />
          <AppButton
            disabled={email.trim().length === 0}
            loading={isSubmitting}
            onPress={() => void requestCode()}
            size="lg"
            title="Send reset code"
          />
        </View>
      ) : (
        <View style={styles.form}>
          <TextField
            autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
            error={fieldErrors.code}
            inputMode="numeric"
            keyboardType="number-pad"
            label="Reset code"
            maxLength={6}
            onChangeText={(value) => {
              setCode(value.replace(/[^0-9]/g, ''));
              setFormError(null);
            }}
            placeholder="000000"
            style={styles.codeInput}
            value={code}
          />
          <PasswordField
            autoComplete="new-password"
            error={fieldErrors.password}
            icon="lock-outline"
            label="New password"
            onChangeText={(value) => {
              setPassword(value);
              setFormError(null);
            }}
            value={password}
          />
          <PasswordField
            autoComplete="new-password"
            error={fieldErrors.password}
            icon="lock-check-outline"
            label="Confirm new password"
            onChangeText={(value) => {
              setPasswordConfirmation(value);
              setFormError(null);
            }}
            value={passwordConfirmation}
          />
          <AppText muted variant="caption">
            Use at least 8 characters with uppercase, lowercase, number, and symbol.
          </AppText>
          <AppButton
            disabled={code.length !== 6 || password.length === 0}
            loading={isSubmitting}
            onPress={() => void handleReset()}
            size="lg"
            title="Update password"
          />
          <Pressable
            accessibilityRole="button"
            disabled={cooldown > 0 || isSubmitting}
            onPress={() => void requestCode()}
            style={({ pressed }) => [
              styles.resend,
              { opacity: cooldown > 0 ? 0.5 : pressed ? 0.7 : 1 },
            ]}
          >
            <AppText style={{ color: theme.colors.primaryText, fontWeight: '600' }}>
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </AppText>
          </Pressable>
        </View>
      )}

      <View style={styles.footer}>
        <Link href="/(auth)/login" asChild>
          <Pressable accessibilityRole="link" style={styles.link}>
            <AppText style={{ color: theme.colors.primaryText, fontWeight: '600' }}>
              Back to sign in
            </AppText>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  codeInput: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 8,
    textAlign: 'center',
  },
  resend: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  footer: {
    alignItems: 'center',
    marginTop: 8,
  },
  link: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
  },
});
