import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type AppButtonProps = {
  title: string;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'md' | 'lg';
  icon?: IconName;
};

export function AppButton({
  title,
  onPress,
  accessibilityLabel,
  disabled = false,
  loading = false,
  variant = 'primary',
  size = 'md',
  icon,
}: AppButtonProps) {
  const theme = useTheme();
  const isInactive = disabled || loading;
  const backgroundColor =
    variant === 'primary'
      ? theme.colors.primary
      : variant === 'danger'
        ? theme.colors.danger
        : variant === 'secondary'
          ? theme.colors.surfaceMuted
          : 'transparent';
  const textColor =
    variant === 'primary'
      ? theme.colors.onPrimary
      : variant === 'danger'
        ? theme.colors.onDanger
        : variant === 'ghost'
          ? theme.colors.primaryText
          : theme.colors.text;
  const isLarge = size === 'lg';

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole="button"
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderRadius: isLarge ? theme.radii.lg : theme.radii.md,
          minHeight: isLarge ? 52 : 44,
          opacity: isInactive ? 0.55 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed && !isInactive ? 0.98 : 1 }],
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <MaterialCommunityIcons
              color={textColor}
              name={icon}
              size={isLarge ? 22 : 18}
            />
          ) : null}
          <AppText
            style={{
              color: textColor,
              fontSize: isLarge ? theme.typography.body : theme.typography.label,
              fontWeight: '700',
            }}
          >
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
});
