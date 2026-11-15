import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { requestPermissionsAsync as requestMediaPermissionsAsync } from 'expo-media-library';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme/useTheme';
import { markPermissionsIntroSeen } from '@/utils/permissionsGate';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const PERMISSIONS: { icon: IconName; title: string; description: string }[] = [
  {
    icon: 'map-marker-outline',
    title: 'Location',
    description: 'Used to map your walks and jogs and measure distance.',
  },
  {
    icon: 'bell-outline',
    title: 'Notifications',
    description: 'Used for workout reminders you schedule yourself.',
  },
  {
    icon: 'image-outline',
    title: 'Photos & media',
    description: 'Used to save share cards of your achievements.',
  },
];

export default function PermissionsScreen() {
  const { user } = useAuth();
  const theme = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function finish() {
    if (user) {
      await markPermissionsIntroSeen(user.id);
    }
    router.replace('/(tabs)');
  }

  async function handleAllow() {
    setIsSubmitting(true);

    await Location.requestForegroundPermissionsAsync().catch(() => null);
    await Notifications.requestPermissionsAsync().catch(() => null);
    await requestMediaPermissionsAsync().catch(() => null);

    await finish();
    setIsSubmitting(false);
  }

  return (
    <Screen>
      <AuthHeader
        subtitle="HealthSync needs a few permissions to work properly. You can change these later in your device settings."
        title="App permissions"
      />
      <Card style={styles.card}>
        {PERMISSIONS.map((permission, index) => (
          <View key={permission.title}>
            {index > 0 ? (
              <View
                style={[styles.divider, { backgroundColor: theme.colors.border }]}
              />
            ) : null}
            <View style={styles.row}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.colors.primarySurface },
                ]}
              >
                <MaterialCommunityIcons
                  color={theme.colors.primary}
                  name={permission.icon}
                  size={24}
                />
              </View>
              <View style={styles.rowText}>
                <AppText variant="label">{permission.title}</AppText>
                <AppText muted variant="caption">
                  {permission.description}
                </AppText>
              </View>
            </View>
          </View>
        ))}
      </Card>
      <AppButton
        loading={isSubmitting}
        onPress={() => void handleAllow()}
        size="lg"
        title="Allow permissions"
      />
      <AppButton
        disabled={isSubmitting}
        onPress={() => void finish()}
        title="Skip for now"
        variant="ghost"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 4,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 10,
  },
  iconBadge: {
    alignItems: 'center',
    borderRadius: 12,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
  },
});
