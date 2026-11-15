import { QueryClientProvider } from '@tanstack/react-query';
import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { createQueryClient } from '@/api/queryClient';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { IntroSplash } from '@/components/IntroSplash';
import { LoadingScreen } from '@/components/LoadingScreen';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { useTheme } from '@/theme/useTheme';

function RootNavigator() {
  const { isLoading, token, user } = useAuth();
  const segments = useSegments();
  const theme = useTheme();
  const currentGroup = segments[0];

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (token && user?.email_verified === false && currentGroup !== 'verify') {
    return <Redirect href="/verify" />;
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
