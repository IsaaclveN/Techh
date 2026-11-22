import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentProps } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useAuth } from '@/auth/AuthProvider';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { markOnboardingSeen } from '@/utils/onboardingGate';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type Slide = {
  icon: IconName;
  eyebrow: string;
  title: string;
  description: string;
};

const SLIDES: Slide[] = [
  {
    icon: 'map-marker-path',
    eyebrow: 'Activity',
    title: 'Track every step',
    description: 'Record walks and jogs with GPS. See your distance, pace, and route.',
  },
  {
    icon: 'food-apple-outline',
    eyebrow: 'Nutrition',
    title: 'Log meals and water',
    description: 'Keep your meals and daily hydration together in one simple log.',
  },
  {
    icon: 'dumbbell',
    eyebrow: 'Workouts',
    title: 'Follow guided workouts',
    description: 'Each exercise comes with a demo and a built-in timer, even offline.',
  },
  {
    icon: 'trophy-outline',
    eyebrow: 'Progress',
    title: 'Earn XP and badges',
    description: 'Stay consistent to level up, keep your streak, and unlock achievements.',
  },
  {
    icon: 'shield-lock-outline',
    eyebrow: 'Privacy',
    title: 'Your health, your data',
    description: 'Health records and recommendations stay private to your account.',
  },
];

export default function OnboardingScreen() {
  const { user } = useAuth();
  const { replay } = useLocalSearchParams<{ replay?: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const [scrollX] = useState(() => new Animated.Value(0));
  const [index, setIndex] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);
  const isLast = index === SLIDES.length - 1;
  const heroHeight = Math.round(height * 0.52);

  async function finish() {
    if (isFinishing) {
      return;
    }
    setIsFinishing(true);
    if (user) {
      await markOnboardingSeen(user.id);
    }
    if (replay === '1' && router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  }

  function goTo(next: number) {
    listRef.current?.scrollToIndex({ index: next, animated: !reducedMotion });
    setIndex(next);
  }

  function handleMomentumEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <View pointerEvents="none" style={[styles.hero, { height: heroHeight }]}>
        <Svg height={heroHeight} width={width}>
          <Defs>
            <LinearGradient id="onboardHero" x1="0" x2="1" y1="0" y2="1">
              <Stop offset="0" stopColor={theme.colors.heroStart} />
              <Stop offset="1" stopColor={theme.colors.heroEnd} />
            </LinearGradient>
          </Defs>
          <Rect fill="url(#onboardHero)" height={heroHeight} width={width} />
          <Circle cx={width - 30} cy={40} fill={theme.colors.heroOverlay} opacity={0.5} r={110} />
          <Circle cx={20} cy={heroHeight - 10} fill={theme.colors.heroOverlay} opacity={0.35} r={80} />
        </Svg>
      </View>

      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <View style={styles.brand}>
          <MaterialCommunityIcons color={theme.colors.onHero} name="heart-pulse" size={20} />
          <AppText style={{ color: theme.colors.onHero }} variant="label">
            HealthSync
          </AppText>
        </View>
        {!isLast ? (
          <Pressable
            accessibilityLabel="Skip tutorial"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => void finish()}
            style={({ pressed }) => [
              styles.skip,
              { backgroundColor: theme.colors.heroOverlay, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <AppText style={{ color: theme.colors.onHero }} variant="label">
              Skip
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <Animated.FlatList
        bounces={false}
        data={SLIDES}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        horizontal
        keyExtractor={(item) => item.title}
        onMomentumScrollEnd={handleMomentumEnd}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: false,
        })}
        pagingEnabled
        ref={listRef}
        renderItem={({ item, index: slideIndex }) => {
          const range = [(slideIndex - 1) * width, slideIndex * width, (slideIndex + 1) * width];
          const fade = scrollX.interpolate({
            inputRange: range,
            outputRange: [0, 1, 0],
            extrapolate: 'clamp',
          });
          const scale = reducedMotion
            ? 1
            : scrollX.interpolate({
                inputRange: range,
                outputRange: [0.75, 1, 0.75],
                extrapolate: 'clamp',
              });
          const shift = reducedMotion
            ? 0
            : scrollX.interpolate({
                inputRange: range,
                outputRange: [24, 0, -24],
                extrapolate: 'clamp',
              });

          return (
            <View style={{ width }}>
              <View
                style={[styles.illustration, { height: heroHeight, paddingTop: insets.top + 40 }]}
              >
                <Animated.View style={{ opacity: fade, transform: [{ scale }] }}>
                  <View style={[styles.ringOuter, { borderColor: theme.colors.heroOverlay }]}>
                    <View style={[styles.ringInner, { backgroundColor: theme.colors.heroOverlay }]}>
                      <View
                        style={[
                          styles.iconDisc,
                          { backgroundColor: theme.colors.surface },
                          theme.elevation.raised,
                          { shadowColor: theme.colors.shadow },
                        ]}
                      >
                        <MaterialCommunityIcons
                          color={theme.colors.primary}
                          name={item.icon}
                          size={52}
                        />
                      </View>
                    </View>
                  </View>
                </Animated.View>
              </View>
              <Animated.View
                style={[styles.copy, { opacity: fade, transform: [{ translateX: shift }] }]}
              >
                <AppText
                  style={{ color: theme.colors.primaryText, letterSpacing: 1.2 }}
                  variant="caption"
                >
                  {item.eyebrow.toUpperCase()}
                </AppText>
                <AppText style={styles.centered} variant="title">
                  {item.title}
                </AppText>
                <AppText muted style={styles.centered} variant="body">
                  {item.description}
                </AppText>
              </Animated.View>
            </View>
          );
        }}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <View accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`} style={styles.dots}>
          {SLIDES.map((slide, dotIndex) => {
            const range = [(dotIndex - 1) * width, dotIndex * width, (dotIndex + 1) * width];

            return (
              <Animated.View
                key={slide.title}
                style={[
                  styles.dot,
                  {
                    backgroundColor: scrollX.interpolate({
                      inputRange: range,
                      outputRange: [theme.colors.border, theme.colors.primary, theme.colors.border],
                      extrapolate: 'clamp',
                    }),
                    width: scrollX.interpolate({
                      inputRange: range,
                      outputRange: [8, 26, 8],
                      extrapolate: 'clamp',
                    }),
                  },
                ]}
              />
            );
          })}
        </View>

        {isLast ? (
          <AppButton
            icon="arrow-right"
            loading={isFinishing}
            onPress={() => void finish()}
            size="lg"
            title="Get started"
          />
        ) : (
          <View style={styles.actions}>
            <View style={styles.actionSlot}>
              {index > 0 ? (
                <AppButton
                  onPress={() => goTo(index - 1)}
                  size="lg"
                  title="Back"
                  variant="ghost"
                />
              ) : null}
            </View>
            <View style={styles.actionSlot}>
              <AppButton
                icon="arrow-right"
                onPress={() => goTo(index + 1)}
                size="lg"
                title="Next"
              />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionSlot: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  brand: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  centered: {
    textAlign: 'center',
  },
  copy: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 32,
    paddingTop: 32,
  },
  dot: {
    borderRadius: 4,
    height: 8,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
  },
  footer: {
    gap: 24,
    paddingHorizontal: 24,
  },
  hero: {
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
  },
  iconDisc: {
    alignItems: 'center',
    borderRadius: 56,
    height: 112,
    justifyContent: 'center',
    width: 112,
  },
  illustration: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    alignItems: 'center',
    borderRadius: 80,
    height: 160,
    justifyContent: 'center',
    width: 160,
  },
  ringOuter: {
    alignItems: 'center',
    borderRadius: 104,
    borderWidth: 1.5,
    height: 208,
    justifyContent: 'center',
    width: 208,
  },
  root: {
    flex: 1,
  },
  skip: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: 0,
    paddingHorizontal: 20,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 2,
  },
});
