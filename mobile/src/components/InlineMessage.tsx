import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

export function InlineMessage({
  message,
  tone = 'error',
}: {
  message: string;
  tone?: 'error' | 'info';
}) {
  const theme = useTheme();
  const isError = tone === 'error';
  const color = isError ? theme.colors.danger : theme.colors.primaryText;

  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          backgroundColor: isError
            ? theme.colors.dangerSurface
            : theme.colors.primarySurface,
          borderRadius: theme.radii.md,
        },
      ]}
    >
      <MaterialCommunityIcons
        color={color}
        name={isError ? 'alert-circle-outline' : 'information-outline'}
        size={20}
      />
      <AppText style={[styles.text, { color }]}>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  text: {
    flex: 1,
  },
});
