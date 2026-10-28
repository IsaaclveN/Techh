import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type StatusPillProps = {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
  icon?: IconName;
};

export function StatusPill({ label, tone, icon }: StatusPillProps) {
  const theme = useTheme();
  const palette = {
    success: [theme.colors.successSurface, theme.colors.success],
    warning: [theme.colors.warningSurface, theme.colors.warning],
    danger: [theme.colors.dangerSurface, theme.colors.danger],
    neutral: [theme.colors.surfaceMuted, theme.colors.muted],
  }[tone];

  return (
    <View
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      accessible
      style={[
        styles.pill,
        { backgroundColor: palette[0], borderRadius: theme.radii.pill },
      ]}
    >
      {icon ? <MaterialCommunityIcons color={palette[1]} name={icon} size={16} /> : null}
      <AppText style={{ color: palette[1], fontWeight: '600' }} variant="label">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
