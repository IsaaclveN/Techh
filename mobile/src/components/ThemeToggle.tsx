import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable } from 'react-native';

import { useThemePreference } from '@/theme/ThemeProvider';
import { useTheme } from '@/theme/useTheme';

export function ThemeToggle({ onHero = false }: { onHero?: boolean }) {
  const theme = useTheme();
  const { setPreference } = useThemePreference();
  const isDark = theme.mode === 'dark';

  return (
    <Pressable
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      accessibilityRole="button"
      hitSlop={4}
      onPress={() => setPreference(isDark ? 'light' : 'dark')}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: onHero ? theme.colors.heroOverlay : theme.colors.surfaceMuted,
        borderRadius: theme.radii.pill,
        height: theme.minimumTouchTarget,
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
        width: theme.minimumTouchTarget,
      })}
    >
      <MaterialCommunityIcons
        color={onHero ? theme.colors.onHero : theme.colors.primaryText}
        name={isDark ? 'white-balance-sunny' : 'weather-night'}
        size={22}
      />
    </Pressable>
  );
}
