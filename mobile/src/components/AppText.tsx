import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { useTheme } from '@/theme/useTheme';

type AppTextProps = PropsWithChildren<
  TextProps & {
    variant?:
      | 'body'
      | 'caption'
      | 'label'
      | 'title'
      | 'display'
      | 'subtitle'
      | 'metric';
    muted?: boolean;
  }
>;

const FONT_BY_WEIGHT: Record<string, string> = {
  '400': 'PlusJakartaSans_400Regular',
  '500': 'PlusJakartaSans_400Regular',
  '600': 'PlusJakartaSans_600SemiBold',
  '700': 'PlusJakartaSans_700Bold',
  bold: 'PlusJakartaSans_700Bold',
  '800': 'PlusJakartaSans_800ExtraBold',
  '900': 'PlusJakartaSans_800ExtraBold',
};

export function AppText({
  children,
  style,
  variant = 'body',
  muted = false,
  ...props
}: AppTextProps) {
  const theme = useTheme();
  const defaultWeight =
    variant === 'title' || variant === 'display' || variant === 'metric'
      ? '700'
      : variant === 'subtitle' || variant === 'label'
        ? '600'
        : '400';
  const { fontWeight, ...flatStyle } = StyleSheet.flatten(style) ?? {};
  const weight = String(fontWeight ?? defaultWeight);

  return (
    <Text
      {...props}
      style={[
        {
          color: muted ? theme.colors.muted : theme.colors.text,
          fontSize: theme.typography[variant],
          lineHeight: theme.typography[variant] * (variant === 'metric' ? 1.15 : 1.4),
          fontFamily: FONT_BY_WEIGHT[weight] ?? FONT_BY_WEIGHT['400'],
        },
        variant === 'metric' ? { fontVariant: ['tabular-nums'] } : null,
        flatStyle,
      ]}
    >
      {children}
    </Text>
  );
}
