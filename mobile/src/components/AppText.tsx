import type { PropsWithChildren } from 'react';
import { Text, type TextProps } from 'react-native';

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

export function AppText({
  children,
  style,
  variant = 'body',
  muted = false,
  ...props
}: AppTextProps) {
  const theme = useTheme();
  const isStrong =
    variant === 'title' || variant === 'display' || variant === 'metric';

  return (
    <Text
      {...props}
      style={[
        {
          color: muted ? theme.colors.muted : theme.colors.text,
          fontSize: theme.typography[variant],
          lineHeight: theme.typography[variant] * (variant === 'metric' ? 1.15 : 1.4),
        },
        isStrong ? { fontWeight: '700' } : null,
        variant === 'subtitle' || variant === 'label' ? { fontWeight: '600' } : null,
        variant === 'metric' ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
