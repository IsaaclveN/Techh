import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme/useTheme';

export default function OAuthCompleteScreen() {
  const params = useLocalSearchParams<{ token?: string; error?: string }>();
  const { completeSocialSignIn } = useAuth();
  const theme = useTheme();
  const [failed, setFailed] = useState(false);

  const providerError = typeof params.error === 'string' ? params.error : null;
  const token = typeof params.token === 'string' ? params.token : null;
  const message = providerError ?? (failed ? 'Could not finish sign-in. Try again.' : null);

  useEffect(() => {
    if (providerError) {
      return;
    }

    if (!token) {
      router.replace('/(auth)/login');
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        await completeSocialSignIn(token);
        if (!cancelled) {
          router.replace('/');
        }
      } catch {
        if (!cancelled) {
          setFailed(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [providerError, token, completeSocialSignIn]);

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 16, paddingTop: 80 }}>
        {message ? (
          <>
            <AppText>{message}</AppText>
            <Link href="/(auth)/login">
              <AppText style={{ color: theme.colors.primaryText, fontWeight: '700' }}>
                Back to sign in
              </AppText>
            </Link>
          </>
        ) : (
          <>
            <ActivityIndicator color={theme.colors.primary} size="large" />
            <AppText muted>Signing you in…</AppText>
          </>
        )}
      </View>
    </Screen>
  );
}
