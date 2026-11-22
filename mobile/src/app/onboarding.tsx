import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useRef, useState, type ComponentProps } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme/useTheme';
import { markOnboardingSeen } from '@/utils/onboardingGate';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type Slide = {
  icon: IconName;
  title: string;
  description: string;
};

const SLIDES: Slide[] = [
  {
    icon: 'map-marker-path',
    title: 'Track every step',
    description:
      'Record walks and jogs with GPS — distance, pace, and your route on a map.',
  },
  {
    icon: 'food-apple-outline',
    title: 'Log meals and water',
    description:
      'Keep your meal history and daily hydration in one place.',
  },
  {
    icon: 'dumbbell',
    title: 'Guided workouts',
    description:
      'Follow exercise demos with a built-in timer, even offline.',
  },
  {
    icon: 'trophy-outline',
    title: 'Earn XP and badges',
    description:
      'Stay consistent to level up, keep your streak, and unlock achievements.',
  },
  {
    icon: 'heart-pulse',
    title: 'Your health, your data',
    description:
      'Health records and personal recommendations — visible only to you.',
  },
];

export default function OnboardingScreen() {
  const { user } = useAuth();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;

  async function finish() {
    if (user) {
      await markOnboardingSeen(user.id);
    }
    router.replace('/(tabs)');
  }

  function handleNext() {
    if (isLast) {
      void finish();
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  }

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index) {
      setIndex(next);
    }
  }

  return (
    <Screen>
      <View style={styles.topRow}>
        <AppText muted variant="caption">
          {index + 1} of {SLIDES.length}
        </AppText>
        <Pressable
          accessibilityLabel="Skip tutorial"
          accessibilityRole="button"
          onPress={() => void finish()}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <AppText style={{ color: theme.colors.primaryText }} variant="label">
            Skip
          </AppText>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        keyExtractor={(item) => item.title}
        onMomentumScrollEnd={handleScroll}
        pagingEnabled
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: width - 40 }]}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: theme.colors.surfaceMuted },
              ]}
            >
              <MaterialCommunityIcons
                color={theme.colors.primary}
                name={item.icon}
                size={64}
              />
            </View>
            <AppText style={styles.title} variant="title">
              {item.title}
            </AppText>
            <AppText muted style={styles.description} variant="body">
              {item.description}
            </AppText>
          </View>
        )}
        showsHorizontalScrollIndicator={false}
      />

      <View style={styles.dots}>
        {SLIDES.map((slide, dotIndex) => (
          <View
            key={slide.title}
            style={[
              styles.dot,
              {
                backgroundColor:
                  dotIndex === index
                    ? theme.colors.primary
                    : theme.colors.border,
                width: dotIndex === index ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      <AppButton
        onPress={handleNext}
        title={isLast ? 'Get started' : 'Next'}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  description: {
    marginTop: 12,
    textAlign: 'center',
  },
  dot: {
    borderRadius: 4,
    height: 8,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginBottom: 20,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 80,
    height: 160,
    justifyContent: 'center',
    width: 160,
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  title: {
    marginTop: 28,
    textAlign: 'center',
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
});
