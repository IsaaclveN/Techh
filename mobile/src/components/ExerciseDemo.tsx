import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

type Variant =
  | 'bounce'
  | 'birddog'
  | 'bridge'
  | 'buttkick'
  | 'crunch'
  | 'march'
  | 'plank'
  | 'rest'
  | 'spin'
  | 'squat'
  | 'stretch'
  | 'sway'
  | 'wallpush';

type Range = [number, number, number];

type VariantConfig = {
  ms: number;
  lying?: boolean;
  wall?: boolean;
  armL?: Range;
  armR?: Range;
  armSpin?: boolean;
  foreL?: Range;
  foreR?: Range;
  figX?: Range;
  figY?: Range;
  legL?: Range;
  legR?: Range;
  lift?: Range;
  shinL?: Range;
  shinR?: Range;
  upper?: Range;
};

const VARIANTS: Record<Variant, VariantConfig> = {
  bounce: {
    ms: 800,
    armL: [-15, -160, -15],
    armR: [15, 160, 15],
    figY: [0, -14, 0],
    foreL: [0, -25, 0],
    foreR: [0, 25, 0],
    legL: [0, 30, 0],
    legR: [0, -30, 0],
    shinL: [0, -10, 0],
    shinR: [0, 10, 0],
  },
  birddog: {
    ms: 1600,
    lying: true,
    armL: [-40, -100, -40],
    legR: [30, -10, 30],
    shinR: [0, -10, 0],
  },
  bridge: {
    ms: 1500,
    lying: true,
    legL: [-30, -30, -30],
    legR: [-30, -30, -30],
    lift: [0, -10, 0],
    shinL: [45, 45, 45],
    shinR: [45, 45, 45],
  },
  buttkick: {
    ms: 620,
    armL: [-25, 15, -25],
    armR: [15, -25, 15],
    figY: [0, -6, 0],
    legL: [0, 12, 0],
    legR: [12, 0, 12],
    shinL: [0, 85, 0],
    shinR: [-85, 0, -85],
  },
  crunch: {
    ms: 1400,
    lying: true,
    upper: [0, -38, 0],
    armL: [10, -15, 10],
    armR: [10, -15, 10],
    foreL: [0, -15, 0],
    foreR: [0, -15, 0],
  },
  march: {
    ms: 620,
    armL: [-28, 22, -28],
    armR: [22, -28, 22],
    figY: [0, -4, 0],
    legL: [0, 80, 0],
    legR: [-80, 0, -80],
    shinL: [0, -60, 0],
    shinR: [60, 0, 60],
  },
  plank: {
    ms: 1800,
    lying: true,
    lift: [0, -3, 0],
    armL: [-45, -40, -45],
    armR: [45, 40, 45],
    foreL: [35, 30, 35],
    foreR: [-35, -30, -35],
  },
  rest: {
    ms: 1800,
    figY: [0, -5, 0],
    armL: [-12, 12, -12],
    armR: [12, -12, 12],
  },
  spin: {
    ms: 1400,
    armL: [90, 90, 90],
    armR: [-90, -90, -90],
    armSpin: true,
  },
  squat: {
    ms: 1300,
    armL: [-70, -30, -70],
    armR: [70, 30, 70],
    figY: [0, 18, 0],
    legL: [0, 25, 0],
    legR: [0, -25, 0],
    shinL: [0, -20, 0],
    shinR: [0, 20, 0],
    upper: [0, 10, 0],
  },
  stretch: {
    ms: 1600,
    armL: [-160, -25, -160],
    armR: [25, 160, 25],
    figX: [-10, 10, -10],
    foreL: [-15, -5, -15],
    foreR: [5, 15, 5],
    upper: [-6, 6, -6],
  },
  sway: {
    ms: 1500,
    armL: [-28, 22, -28],
    armR: [22, -28, 22],
    figX: [-14, 14, -14],
    legL: [0, 25, 0],
    legR: [-25, 0, -25],
  },
  wallpush: {
    ms: 1200,
    wall: true,
    armL: [-85, -55, -85],
    armR: [-85, -55, -85],
    figX: [0, 10, 0],
    foreL: [0, 45, 0],
    foreR: [0, 45, 0],
    upper: [0, 12, 0],
  },
};

function variantForName(name: string): Variant {
  const key = name.toLowerCase();

  if (key.includes('rest') || key.includes('breath')) {
    return 'rest';
  }
  if (key.includes('jump') || key.includes('jack')) {
    return 'bounce';
  }
  if (key.includes('butt') || key.includes('kick')) {
    return 'buttkick';
  }
  if (key.includes('knee') || key.includes('march')) {
    return 'march';
  }
  if (key.includes('circle')) {
    return 'spin';
  }
  if (key.includes('stretch')) {
    return 'stretch';
  }
  if (key.includes('step')) {
    return 'sway';
  }
  if (key.includes('wall') || key.includes('push')) {
    return 'wallpush';
  }
  if (key.includes('squat')) {
    return 'squat';
  }
  if (key.includes('plank')) {
    return 'plank';
  }
  if (key.includes('crunch')) {
    return 'crunch';
  }
  if (key.includes('bridge')) {
    return 'bridge';
  }
  if (key.includes('bird')) {
    return 'birddog';
  }

  return 'plank';
}

type ExerciseDemoProps = {
  name: string;
  color: string;
  lineColor: string;
};

/**
 * Animated stick-figure demo for guided-workout steps. The figure uses
 * two-segment arms and legs (elbows and knees actually bend) and a ground
 * shadow that reacts to jumps, so each exercise reads clearly without any
 * bundled image or video assets.
 */
export function ExerciseDemo({ name, color, lineColor }: ExerciseDemoProps) {
  const variant = variantForName(name);
  const config = VARIANTS[variant];
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0);
    const animation = Animated.loop(
      Animated.timing(progress, {
        duration: config.ms,
        easing: config.armSpin ? Easing.linear : Easing.inOut(Easing.ease),
        toValue: 1,
        useNativeDriver: true,
      }),
    );

    animation.start();

    return () => animation.stop();
  }, [config, progress]);

  const num = (range?: Range): Animated.AnimatedInterpolation<number> =>
    progress.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: range ?? [0, 0, 0],
    });

  const deg = (range?: Range): Animated.AnimatedInterpolation<string> =>
    progress.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: (range ?? [0, 0, 0]).map((value) => `${value}deg`),
    });

  const armSpin = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const shadowScale = num([1, 0.82, 1]);
  const shadowOpacity = num([0.45, 0.18, 0.45]);

  const figureTransform = config.lying
    ? [{ rotate: '-90deg' as const }, { translateX: num(config.lift) }]
    : [{ translateX: num(config.figX) }, { translateY: num(config.figY) }];

  const limb = (height: number) => (
    <View style={[styles.limb, { backgroundColor: color, height }]} />
  );

  return (
    <View style={styles.container}>
      <View style={[styles.halo, { backgroundColor: color }]} />
      {config.wall ? (
        <View style={[styles.wall, { backgroundColor: lineColor }]} />
      ) : null}

      <Animated.View style={[styles.figure, { transform: figureTransform }]}>
        {/* upper body pivots at the hip so floor work can curl the torso */}
        <Animated.View
          style={[styles.pivot, styles.hip, { transform: [{ rotate: deg(config.upper) }] }]}
        >
          <View style={[styles.head, { backgroundColor: color }]} />
          <View style={[styles.torso, { backgroundColor: color }]} />

          {/* arms: upper arm + forearm so elbows actually bend */}
          <Animated.View
            style={[
              styles.pivot,
              styles.shoulderL,
              { transform: [{ rotate: config.armSpin ? armSpin : deg(config.armL) }] },
            ]}
          >
            {limb(16)}
            <Animated.View
              style={[styles.pivot, styles.jointEnd, { transform: [{ rotate: deg(config.foreL) }] }]}
            >
              {limb(15)}
            </Animated.View>
          </Animated.View>
          <Animated.View
            style={[
              styles.pivot,
              styles.shoulderR,
              { transform: [{ rotate: config.armSpin ? armSpin : deg(config.armR) }] },
            ]}
          >
            {limb(16)}
            <Animated.View
              style={[styles.pivot, styles.jointEnd, { transform: [{ rotate: deg(config.foreR) }] }]}
            >
              {limb(15)}
            </Animated.View>
          </Animated.View>
        </Animated.View>

        {/* legs: thigh + shin so knees actually bend */}
        <Animated.View
          style={[styles.pivot, styles.hipL, { transform: [{ rotate: deg(config.legL) }] }]}
        >
          {limb(20)}
          <Animated.View
            style={[styles.pivot, styles.kneeEnd, { transform: [{ rotate: deg(config.shinL) }] }]}
          >
            {limb(22)}
          </Animated.View>
        </Animated.View>
        <Animated.View
          style={[styles.pivot, styles.hipR, { transform: [{ rotate: deg(config.legR) }] }]}
        >
          {limb(20)}
          <Animated.View
            style={[styles.pivot, styles.kneeEnd, { transform: [{ rotate: deg(config.shinR) }] }]}
          >
            {limb(22)}
          </Animated.View>
        </Animated.View>
      </Animated.View>

      <Animated.View
        style={[
          styles.shadow,
          {
            backgroundColor: lineColor,
            opacity: shadowOpacity,
            transform: [{ scaleX: shadowScale }],
          },
        ]}
      />
      <View style={[styles.ground, { backgroundColor: lineColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    height: 156,
    justifyContent: 'flex-end',
    width: '100%',
  },
  figure: {
    height: 110,
    marginBottom: 8,
    width: 64,
  },
  ground: {
    borderRadius: 2,
    height: 3,
    opacity: 0.45,
    width: '70%',
  },
  halo: {
    borderRadius: 72,
    bottom: 8,
    height: 128,
    opacity: 0.08,
    position: 'absolute',
    width: 128,
  },
  head: {
    borderRadius: 9,
    height: 18,
    left: -9,
    position: 'absolute',
    top: -56,
    width: 18,
  },
  hip: { left: 32, top: 56 },
  hipL: { left: 27, top: 56 },
  hipR: { left: 37, top: 56 },
  jointEnd: { top: 16 },
  kneeEnd: { top: 20 },
  limb: {
    borderRadius: 3,
    left: -3.5,
    position: 'absolute',
    top: 0,
    width: 7,
  },
  pivot: {
    position: 'absolute',
  },
  shadow: {
    borderRadius: 20,
    bottom: 0,
    height: 6,
    position: 'absolute',
    width: 70,
  },
  shoulderL: { left: -6, top: -32 },
  shoulderR: { left: 6, top: -32 },
  torso: {
    borderRadius: 4,
    height: 36,
    left: -4,
    position: 'absolute',
    top: -36,
    width: 8,
  },
  wall: {
    borderRadius: 3,
    height: 110,
    opacity: 0.5,
    position: 'absolute',
    right: 24,
    top: 12,
    width: 6,
  },
});
