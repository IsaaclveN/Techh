import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getErrorMessage, getFieldErrors } from '@/api/errors';
import { useAuth } from '@/auth/AuthProvider';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { InlineMessage } from '@/components/InlineMessage';
import { PasswordField } from '@/components/PasswordField';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useTheme } from '@/theme/useTheme';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    const nextErrors: Record<string, string> = {};

    if (!email.trim()) {
      nextErrors.email = 'Email is required.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    setFieldErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      await signIn(email.trim(), password);
    } catch (error) {
      const errors = getFieldErrors(error);
      setFieldErrors(errors);
      setFormError(
        Object.keys(errors).length === 0 ? getErrorMessage(error) : null,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <AuthHeader
        subtitle="Sign in to track your walks and jogs."
        title="Welcome back"
      />
      {formError ? <InlineMessage message={formError} /> : null}
      <TextField
        autoCapitalize="none"
        autoComplete="email"
        error={fieldErrors.email}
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
      <PasswordField
        autoComplete="current-password"
        error={fieldErrors.password}
        label="Password"
        onChangeText={(value) => {
          setPassword(value);
          setFieldErrors((current) => {
            const next = { ...current };
            delete next.password;
            return next;
          });
          setFormError(null);
        }}
        value={password}
      />
      <AppButton
        loading={isSubmitting}
        onPress={handleSubmit}
        size="lg"
        title="Sign in"
      />
      <View style={styles.footer}>
        <AppText muted>New to HealthSync?</AppText>
        <Link href="/(auth)/register" asChild>
          <Pressable accessibilityRole="link" style={styles.link}>
            <AppText style={{ color: theme.colors.primaryText, fontWeight: '700' }}>
              Create an account
            </AppText>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
