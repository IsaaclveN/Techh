import { Redirect } from 'expo-router';

import { useAuth } from '@/auth/AuthProvider';
import { LoadingScreen } from '@/components/LoadingScreen';

export default function IndexScreen() {
  const { isLoading, token } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  return <Redirect href={token ? '/(tabs)' : '/(auth)/login'} />;
}
