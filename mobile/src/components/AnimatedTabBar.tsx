import type { Tabs } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const INDICATOR_WIDTH = 28;
const SLIDE_MS = 240;
const ICON_MS = 200;

function TabIcon({ children, focused }: { children: React.ReactNode; focused: boolean }) {
  const reduceMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(focused ? 1 : 0));

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(focused ? 1 : 0);
      return;
    }

    Animated.timing(progress, {
      toValue: focused ? 1 : 0,
      duration: ICON_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [focused, progress, reduceMotion]);

  return (
    <Animated.View
      style={{
        transform: [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -1] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function AnimatedTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { width: screenWidth } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [translateX] = useState(() => new Animated.Value(0));
  const segment = width / state.routes.length;
  const labelFontSize = segment === 0 ? 12 : Math.min(12, Math.max(8.5, (segment - 4) / 7));
  const iconSize = screenWidth < 360 ? 22 : 24;
  const target = state.index * segment + (segment - INDICATOR_WIDTH) / 2;

  useEffect(() => {
    if (width === 0) {
      return;
    }

    if (reduceMotion) {
      translateX.setValue(target);
      return;
    }

    Animated.timing(translateX, {
      toValue: target,
      duration: SLIDE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [reduceMotion, target, translateX, width]);

  return (
    <View
      onLayout={(event) => {
        const nextWidth = event.nativeEvent.layout.width;
        if (nextWidth !== width) {
          translateX.setValue(state.index * (nextWidth / state.routes.length) + (nextWidth / state.routes.length - INDICATOR_WIDTH) / 2);
          setWidth(nextWidth);
        }
      }}
      style={[
        styles.bar,
        {
          backgroundColor: theme.colors.tabBar,
          paddingBottom: Math.max(insets.bottom, 8),
          shadowColor: theme.colors.shadow,
          shadowOpacity: theme.mode === 'light' ? 0.08 : 0.4,
        },
      ]}
    >
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            { backgroundColor: theme.colors.primary, transform: [{ translateX }] },
          ]}
        />
      ) : null}
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const color = focused ? theme.colors.primaryText : theme.colors.muted;
        const label = typeof options.title === 'string' ? options.title : route.name;
        const badge = options.tabBarBadge;

        return (
          <Pressable
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            key={route.key}
            onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            onPress={() => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!focused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            }}
            style={({ pressed }) => [
              styles.item,
              { minHeight: theme.minimumTouchTarget, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <View>
              <TabIcon focused={focused}>
                {options.tabBarIcon?.({ focused, color, size: iconSize })}
              </TabIcon>
              {badge !== undefined && badge !== null ? (
                <View style={[styles.badge, { backgroundColor: theme.colors.danger }]}>
                  <AppText style={{ color: theme.colors.onDanger, fontSize: 10, fontWeight: '700' }}>
                    {String(badge)}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText
              allowFontScaling={false}
              numberOfLines={1}
              style={{
                color,
                fontFamily: focused ? 'PlusJakartaSans_700Bold' : 'PlusJakartaSans_600SemiBold',
                fontSize: labelFontSize,
                flexShrink: 1,
              }}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    elevation: 12,
    flexDirection: 'row',
    paddingTop: 8,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
  },
  indicator: {
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    height: 3,
    left: 0,
    position: 'absolute',
    top: 0,
    width: INDICATOR_WIDTH,
  },
  item: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
    justifyContent: 'center',
  },
  badge: {
    alignItems: 'center',
    borderRadius: 999,
    height: 16,
    justifyContent: 'center',
    minWidth: 16,
    paddingHorizontal: 4,
    position: 'absolute',
    right: -10,
    top: -4,
  },
});
