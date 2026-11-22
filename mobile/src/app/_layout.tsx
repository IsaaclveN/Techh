import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClientProvider } from '@tanstack/react-query';
import { Redirect, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { createQueryClient } from '@/api/queryClient';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { IntroSplash } from '@/components/IntroSplash';
import { LoadingScreen } from '@/components/LoadingScreen';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { useTheme } from '@/theme/useTheme';
import { hasSeenOnboarding, onOnboardingMarked } from '@/utils/onboardingGate';
import { hasSeenPermissionsIntro, onPermissionsIntroMarked } from '@/utils/permissionsGate';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { isLoading, token, user } = useAuth();
  const segments = useSegments();
  const theme = useTheme();
  const currentGroup = segments[0];
  const [permCheck, setPermCheck] = useState<{ id: number; seen: boolean } | null>(null);
  const [onboardCheck, setOnboardCheck] = useState<{ id: number; seen: boolean } | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (userId === undefined) {
      return undefined;
    }

    let active = true;
    void hasSeenPermissionsIntro(userId).then((seen) => {
      if (active) {
        setPermCheck({ id: userId, seen });
      }
    });
    void hasSeenOnboarding(userId).then((seen) => {
      if (active) {
        setOnboardCheck({ id: userId, seen });
      }
    });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (userId === undefined) {
      return undefined;
    }

    const offPermissions = onPermissionsIntroMarked(() =>
      setPermCheck({ id: userId, seen: true }),
    );
    const offOnboarding = onOnboardingMarked(() =>
      setOnboardCheck({ id: userId, seen: true }),
    );

    return () => {
      offPermissions();
      offOnboarding();
    };
  }, [userId]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (token && user?.email_verified === false && currentGroup !== 'verify') {
    return <Redirect href="/verify" />;
  }

  if (
    token &&
    user &&
    user.email_verified !== false &&
    permCheck?.id === user.id &&
    permCheck.seen === false &&
    currentGroup !== 'permissions'
  ) {
    return <Redirect href="/permissions" />;
  }

  if (
    token &&
    user &&
    user.email_verified !== false &&
    permCheck?.id === user.id &&
    permCheck.seen === true &&
    onboardCheck?.id === user.id &&
    onboardCheck.seen === false &&
    currentGroup !== 'onboarding'
  ) {
    return <Redirect href="/onboarding" />;
  }

  if (token && currentGroup === '(auth)') {
    return <Redirect href="/(tabs)" />;
  }

  if (!token && currentGroup === '(tabs)') {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="assistant" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  const [fontTimedOut, setFontTimedOut] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const ready = fontsLoaded || Boolean(fontError) || fontTimedOut;

  useEffect(() => {
    const timer = setTimeout(() => setFontTimedOut(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RootNavigator />
          <IntroSplash />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
