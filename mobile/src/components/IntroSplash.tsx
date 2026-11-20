import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

import { AppText } from '@/components/AppText';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

const SHOW_MS = 1500;
const FADE_MS = 350;

export function IntroSplash() {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [overlayOpacity] = useState(() => new Animated.Value(1));
  const [entranceScale] = useState(() => new Animated.Value(0.55));
  const [entranceOpacity] = useState(() => new Animated.Value(0));
  const [heartbeat] = useState(() => new Animated.Value(1));
  const [textOpacity] = useState(() => new Animated.Value(0));
  const [textShift] = useState(() => new Animated.Value(14));

  useEffect(() => {
    if (reduceMotion) {
      entranceOpacity.setValue(1);
      entranceScale.setValue(1);
      textOpacity.setValue(1);
      textShift.setValue(0);
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(heartbeat, {
          toValue: 1.14,
          duration: 130,
          useNativeDriver: true,
        }),
        Animated.timing(heartbeat, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.timing(heartbeat, {
          toValue: 1.14,
          duration: 130,
          useNativeDriver: true,
        }),
        Animated.timing(heartbeat, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
      ]),
    );

    if (!reduceMotion) Animated.parallel([
      Animated.timing(entranceOpacity, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(entranceScale, {
        toValue: 1,
        duration: 440,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(260),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 320,
            useNativeDriver: true,
          }),
          Animated.timing(textShift, {
            toValue: 0,
            duration: 320,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();
    if (!reduceMotion) pulse.start();

    const fadeOut = setTimeout(() => {
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: FADE_MS,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }, SHOW_MS);

    return () => {
      clearTimeout(fadeOut);
      pulse.stop();
    };
  }, [entranceOpacity, entranceScale, heartbeat, overlayOpacity, reduceMotion, textOpacity, textShift]);

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.container,
        { backgroundColor: theme.colors.heroStart, opacity: overlayOpacity },
      ]}
    >
      <Animated.View
        style={{
          opacity: entranceOpacity,
          transform: [{ scale: entranceScale }],
        }}
      >
        <Animated.View
          style={[styles.iconBadge, { transform: [{ scale: heartbeat }] }]}
        >
          <MaterialCommunityIcons
            color="#FFFFFF"
            name="heart-pulse"
            size={64}
          />
        </Animated.View>
      </Animated.View>
      <Animated.View
        style={{
          alignItems: 'center',
          opacity: textOpacity,
          transform: [{ translateY: textShift }],
        }}
      >
        <AppText style={styles.title} variant="display">
          HealthSync
        </AppText>
        <AppText style={styles.tagline} variant="subtitle">
          Your wellness, in sync
        </AppText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 24,
    justifyContent: 'center',
    zIndex: 99,
  },
  iconBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 44,
    height: 120,
    justifyContent: 'center',
    width: 120,
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.75)',
    marginTop: 4,
  },
  title: {
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
