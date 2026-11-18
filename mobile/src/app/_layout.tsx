import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClientProvider } from '@tanstack/react-query';
import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { createQueryClient } from '@/api/queryClient';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { IntroSplash } from '@/components/IntroSplash';
import { LoadingScreen } from '@/components/LoadingScreen';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { useTheme } from '@/theme/useTheme';
import { hasSeenPermissionsIntro, onPermissionsIntroMarked } from '@/utils/permissionsGate';

function RootNavigator() {
  const { isLoading, token, user } = useAuth();
  const segments = useSegments();
  const theme = useTheme();
  const currentGroup = segments[0];
  const [permCheck, setPermCheck] = useState<{ id: number; seen: boolean } | null>(null);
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

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (userId === undefined) {
      return undefined;
    }

    return onPermissionsIntroMarked(() => setPermCheck({ id: userId, seen: true }));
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
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  if (!fontsLoaded && !fontError) {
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
