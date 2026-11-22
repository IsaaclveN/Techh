import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { FadeIn } from '@/components/FadeIn';
import { useTheme } from '@/theme/useTheme';

export function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const theme = useTheme();

  return (
    <FadeIn style={styles.container}>
      <View style={styles.brandRow}>
        <View style={[styles.logo, { backgroundColor: theme.colors.primary }]}>
          <MaterialCommunityIcons
            color={theme.colors.onPrimary}
            name="heart-pulse"
            size={26}
          />
        </View>
        <AppText variant="title">HealthSync</AppText>
      </View>
      <View style={styles.text}>
        <AppText accessibilityRole="header" variant="display">
          {title}
        </AppText>
        <AppText muted>{subtitle}</AppText>
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 28,
    marginBottom: 8,
    marginTop: 24,
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  logo: {
    alignItems: 'center',
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  text: {
    gap: 6,
  },
});
