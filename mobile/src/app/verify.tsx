import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { useAuth } from '@/auth/AuthProvider';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { InlineMessage } from '@/components/InlineMessage';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useTheme } from '@/theme/useTheme';

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyScreen() {
  const { user, verifyEmail, resendVerificationCode, signOut } = useAuth();
  const theme = useTheme();
  const [code, setCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }

    const timer = setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleVerify() {
    if (code.length !== 6) {
      setFormError('Enter the 6-digit code from your email.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      await verifyEmail(code);
      router.replace('/(tabs)');
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    setIsSubmitting(true);
    setFormError(null);
    setNotice(null);

    try {
      await resendVerificationCode();
      setNotice('A new code was sent to your email.');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setCode('');
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUseDifferentAccount() {
    await signOut();
    router.replace('/(auth)/login');
  }

  return (
    <Screen>
      <AuthHeader
        subtitle="Enter the 6-digit code we sent to your email."
        title="Verify your email"
      />
      <View style={styles.form}>
        {user?.email ? (
          <AppText style={{ color: theme.colors.muted, textAlign: 'center' }} variant="caption">
            Sent to {user.email}
          </AppText>
        ) : null}
        <TextField
          autoCapitalize="none"
          autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
          error={formError ?? undefined}
          inputMode="numeric"
          keyboardType="number-pad"
          label="Verification code"
          maxLength={6}
          onChangeText={(value) => {
            setCode(value.replace(/[^0-9]/g, ''));
            setFormError(null);
          }}
          placeholder="000000"
          style={styles.codeInput}
          value={code}
        />
        {notice ? <InlineMessage message={notice} tone="info" /> : null}
        <AppButton
          disabled={code.length !== 6}
          loading={isSubmitting}
          onPress={() => void handleVerify()}
          size="lg"
          title="Verify"
        />
        <Pressable
          accessibilityRole="button"
          disabled={cooldown > 0 || isSubmitting}
          onPress={() => void handleResend()}
          style={({ pressed }) => [
            styles.resend,
            { opacity: cooldown > 0 ? 0.5 : pressed ? 0.7 : 1 },
          ]}
        >
          <AppText style={{ color: theme.colors.primary, fontWeight: '600' }}>
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void handleUseDifferentAccount()}
          style={({ pressed }) => [styles.switchAccount, { opacity: pressed ? 0.7 : 1 }]}
        >
          <AppText style={{ color: theme.colors.muted }} variant="caption">
            Wrong email? Use a different account
          </AppText>
        </Pressable>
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
  switchAccount: {
    alignItems: 'center',
    paddingVertical: 4,
  },
});
