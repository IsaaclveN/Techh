import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/useTheme';

type CardProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  tone?: 'default' | 'muted' | 'primary';
}>;

export function Card({ children, style, tone = 'default' }: CardProps) {
  const theme = useTheme();
  const backgroundColor =
    tone === 'primary'
      ? theme.colors.primarySurface
      : tone === 'muted'
        ? theme.colors.surfaceMuted
        : theme.colors.surface;

  return (
    <View
      style={[
        styles.card,
        theme.mode === 'light' ? theme.elevation.card : null,
        {
          backgroundColor,
          borderColor: theme.colors.border,
          borderRadius: 20,
          borderWidth: theme.mode === 'dark' ? StyleSheet.hairlineWidth : 0,
          shadowColor: theme.colors.shadow,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
  },
});
