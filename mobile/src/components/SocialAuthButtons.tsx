import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useAuth, type SocialProvider } from '@/auth/AuthProvider';
import { AppText } from '@/components/AppText';
import { InlineMessage } from '@/components/InlineMessage';
import { useTheme } from '@/theme/useTheme';

export function SocialAuthButtons() {
  const { signInWithSocial } = useAuth();
  const theme = useTheme();
  const [busyProvider, setBusyProvider] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePress(provider: SocialProvider) {
    setError(null);
    setBusyProvider(provider);

    try {
      await signInWithSocial(provider);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Try again.');
    } finally {
      setBusyProvider(null);
    }
  }

  function renderButton(provider: SocialProvider, icon: 'google' | 'facebook', label: string) {
    const isBusy = busyProvider === provider;

    return (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ busy: isBusy }}
        disabled={busyProvider !== null}
        onPress={() => void handlePress(provider)}
        style={({ pressed }) => [
          styles.socialButton,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.md,
            opacity: busyProvider && !isBusy ? 0.55 : pressed ? 0.85 : 1,
          },
        ]}
      >
        {isBusy ? (
          <ActivityIndicator color={theme.colors.primaryText} />
        ) : (
          <View style={styles.socialContent}>
            <MaterialCommunityIcons color={theme.colors.text} name={icon} size={20} />
            <AppText style={{ color: theme.colors.text, fontWeight: '600' }} variant="label">
              {label}
            </AppText>
          </View>
        )}
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.divider}>
        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
        <AppText muted variant="caption">
          or continue with
        </AppText>
        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
      </View>
      {error ? <InlineMessage message={error} /> : null}
      {renderButton('google', 'google', 'Continue with Google')}
      {renderButton('facebook', 'facebook', 'Continue with Facebook')}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
    marginTop: 4,
  },
  divider: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginVertical: 4,
  },
  line: {
    flex: 1,
    height: 1,
  },
  socialButton: {
    alignItems: 'center',
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  socialContent: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
});
