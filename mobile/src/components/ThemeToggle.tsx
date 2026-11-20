import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { Animated, Pressable } from 'react-native';

import { useThemePreference } from '@/theme/ThemeProvider';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

export function ThemeToggle({ onHero = false }: { onHero?: boolean }) {
  const theme = useTheme();
  const { setPreference } = useThemePreference();
  const isDark = theme.mode === 'dark';
  const reduceMotion = useReducedMotion();
  const [swap] = useState(() => new Animated.Value(isDark ? 1 : 0));
  const [press] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      swap.setValue(isDark ? 1 : 0);
      return;
    }

    Animated.spring(swap, {
      toValue: isDark ? 1 : 0,
      useNativeDriver: true,
      damping: 18,
      stiffness: 90,
      mass: 1,
    }).start();
  }, [isDark, reduceMotion, swap]);

  const sunStyle = {
    opacity: swap.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [
      { rotate: swap.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '160deg'] }) },
      { scale: swap.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) },
    ],
  };

  const moonStyle = {
    opacity: swap,
    transform: [
      { rotate: swap.interpolate({ inputRange: [0, 1], outputRange: ['-160deg', '0deg'] }) },
      { scale: swap.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
    ],
  };

  const iconColor = onHero ? theme.colors.onHero : theme.colors.primaryText;

  return (
    <Pressable
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      accessibilityRole="button"
      hitSlop={4}
      onPress={(event) =>
        setPreference(isDark ? 'light' : 'dark', {
          x: event.nativeEvent.pageX,
          y: event.nativeEvent.pageY,
        })
      }
      onPressIn={() =>
        Animated.spring(press, {
          toValue: 0.85,
          useNativeDriver: true,
          damping: 12,
          stiffness: 300,
        }).start()
      }
      onPressOut={() =>
        Animated.spring(press, {
          toValue: 1,
          useNativeDriver: true,
          damping: 10,
          stiffness: 260,
        }).start()
      }
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: onHero ? theme.colors.heroOverlay : theme.colors.surfaceMuted,
        borderRadius: theme.radii.pill,
        height: theme.minimumTouchTarget,
        justifyContent: 'center',
        opacity: pressed ? 0.9 : 1,
        width: theme.minimumTouchTarget,
      })}
    >
      <Animated.View style={{ transform: [{ scale: press }] }}>
        <Animated.View style={[sunStyle, { position: 'absolute' }]}>
          <MaterialCommunityIcons
            color={iconColor}
            name="white-balance-sunny"
            size={22}
          />
        </Animated.View>
        <Animated.View style={moonStyle}>
          <MaterialCommunityIcons
            color={iconColor}
            name="weather-night"
            size={22}
          />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
