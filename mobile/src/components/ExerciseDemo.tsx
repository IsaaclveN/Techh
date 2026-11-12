import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

const AnimatedG = Animated.createAnimatedComponent(G);

const BODY = '#4B5D72';
const BODY_DARK = '#3C4B5C';
const HAIR = '#1F2833';
const SHORTS = '#1E2D3D';
const SHOE = '#1E2D3D';

type Range = [number, number, number];

type Variant =
  | 'birddog'
  | 'bounce'
  | 'bridge'
  | 'buttkick'
  | 'crunch'
  | 'highknees'
  | 'march'
  | 'plank'
  | 'rest'
  | 'spin'
  | 'squat'
  | 'stretch'
  | 'sway'
  | 'wallpush';

type VariantConfig = {
  ms: number;
  side?: boolean;
  wall?: boolean;
  mat?: boolean;
  armSpin?: boolean;
  armL?: Range;
  armR?: Range;
  foreL?: Range;
  foreR?: Range;
  figX?: Range;
  figY?: Range;
  legL?: Range;
  legR?: Range;
  shinL?: Range;
  shinR?: Range;
  upper?: Range;
  px?: number;
  py?: number;
  faceUp?: boolean;
  torso?: Range;
  chest?: Range;
  arm?: Range;
  fore?: Range;
  leg?: Range;
  legB?: Range;
  shin?: Range;
  shinB?: Range;
  bodyX?: Range;
  bodyY?: Range;
};

const VARIANTS: Record<Variant, VariantConfig> = {
  march: {
    ms: 620,
    armL: [-35, 30, -35],
    armR: [30, -35, 30],
    figY: [0, -4, 0],
    legL: [0, 70, 0],
    legR: [-70, 0, -70],
    shinL: [0, -75, 0],
    shinR: [-75, 0, -75],
  },
  sway: {
    ms: 1500,
    armL: [-35, 25, -35],
    armR: [25, -35, 25],
    figX: [-14, 14, -14],
    legL: [0, 25, 0],
    legR: [-25, 0, -25],
  },
  stretch: {
    ms: 1600,
    armL: [-168, -168, -168],
    armR: [168, 168, 168],
    figX: [-8, 8, -8],
    foreL: [-12, -12, -12],
    foreR: [12, 12, 12],
    upper: [-7, 7, -7],
  },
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
  rest: {
    ms: 1800,
    figY: [0, -5, 0],
    armL: [-12, 12, -12],
    armR: [12, -12, 12],
  },
  spin: {
    ms: 1700,
    side: true,
    px: 100,
    py: 118,
    torso: [182, 182, 182],
    armSpin: true,
    fore: [0, 0, 0],
    leg: [6, 6, 6],
    shin: [-6, -6, -6],
  },
  highknees: {
    ms: 560,
    side: true,
    px: 100,
    py: 118,
    torso: [182, 182, 182],
    arm: [150, 210, 150],
    fore: [-15, -45, -15],
    leg: [-8, 75, -8],
    legB: [75, -8, 75],
    shin: [-10, 75, -10],
    shinB: [75, -10, 75],
    bodyY: [0, -5, 0],
  },
  squat: {
    ms: 1400,
    side: true,
    px: 100,
    py: 118,
    torso: [180, 168, 180],
    arm: [180, 255, 180],
    fore: [0, -12, 0],
    leg: [-5, 55, -5],
    shin: [5, -50, 5],
    bodyY: [0, 16, 0],
  },
  buttkick: {
    ms: 620,
    side: true,
    px: 100,
    py: 118,
    torso: [182, 182, 182],
    arm: [150, 210, 150],
    fore: [-15, -45, -15],
    leg: [0, -12, 0],
    legB: [-12, 0, -12],
    shin: [0, -95, 0],
    shinB: [-95, 0, -95],
    bodyY: [0, -5, 0],
  },
  wallpush: {
    ms: 1300,
    side: true,
    wall: true,
    px: 148,
    py: 118,
    torso: [185, 182, 185],
    arm: [-98, -85, -98],
    fore: [-30, -65, -30],
    leg: [5, 3, 5],
    shin: [-5, -3, -5],
    bodyX: [0, -9, 0],
  },
  plank: {
    ms: 2000,
    side: true,
    mat: true,
    px: 150,
    py: 112,
    torso: [90, 90, 90],
    arm: [-92, -88, -92],
    fore: [92, 88, 92],
    leg: [-92, -90, -92],
    shin: [46, 44, 46],
    bodyY: [0, -3, 0],
  },
  crunch: {
    ms: 1400,
    side: true,
    mat: true,
    faceUp: true,
    px: 150,
    py: 130,
    torso: [90, 90, 90],
    chest: [0, 38, 0],
    arm: [-30, -60, -30],
    fore: [10, 25, 10],
    leg: [-125, -125, -125],
    shin: [100, 100, 100],
  },
  bridge: {
    ms: 1500,
    side: true,
    mat: true,
    faceUp: true,
    px: 150,
    py: 130,
    torso: [90, 78, 90],
    chest: [0, -8, 0],
    arm: [-30, -30, -30],
    leg: [-125, -118, -125],
    shin: [100, 95, 100],
    bodyY: [0, -12, 0],
  },
  birddog: {
    ms: 1700,
    side: true,
    mat: true,
    px: 150,
    py: 108,
    torso: [90, 90, 90],
    arm: [-92, -12, -92],
    fore: [90, 95, 90],
    leg: [-8, -92, -8],
    shin: [92, 95, 92],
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
  if (key.includes('high') && key.includes('knee')) {
    return 'highknees';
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

  return 'rest';
}

type ExerciseDemoProps = {
  name: string;
  color: string;
  lineColor: string;
};

export function ExerciseDemo({ name, color, lineColor }: ExerciseDemoProps) {
  const config = VARIANTS[variantForName(name)];
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0);
    const animation = Animated.loop(
      Animated.timing(progress, {
        duration: config.ms,
        easing: config.armSpin ? Easing.linear : Easing.inOut(Easing.ease),
        toValue: 1,
        useNativeDriver: false,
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

  const spin = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 360],
  });

  if (config.side) {
    const armAngle = config.armSpin ? spin : num(config.arm);
    return (
      <View style={styles.container}>
        <Svg width={200} height={190} viewBox="0 0 200 190">
          <Circle cx={100} cy={96} r={54} fill={color} opacity={0.1} />
          <Rect x={55} y={158} width={90} height={5} rx={2.5} fill={lineColor} opacity={0.35} />
          <Rect x={30} y={166} width={140} height={3} rx={1.5} fill={lineColor} opacity={0.45} />
          {config.mat ? (
            <Rect x={34} y={160} width={132} height={7} rx={3.5} fill={color} opacity={0.35} />
          ) : null}
          {config.wall ? (
            <Rect x={32} y={34} width={6} height={130} rx={3} fill={lineColor} opacity={0.55} />
          ) : null}

          <AnimatedG x={num(config.bodyX)} y={num(config.bodyY)}>
            <G x={config.px ?? 150} y={config.py ?? 112}>
              {/* far leg behind the body */}
              <G x={0} y={4}>
                <AnimatedG rotation={num(config.legB ?? config.leg)} originX={0} originY={0}>
                  <Rect x={-4.5} y={0} width={9} height={26} rx={4.5} fill={BODY_DARK} />
                  <G x={0} y={26}>
                    <AnimatedG rotation={num(config.shinB ?? config.shin)} originX={0} originY={0}>
                      <Rect x={-3.5} y={0} width={7} height={26} rx={3.5} fill={BODY_DARK} />
                      <Rect x={-21} y={20} width={22} height={9} rx={4.5} fill={SHOE} />
                    </AnimatedG>
                  </G>
                </AnimatedG>
              </G>

              {/* torso pivots at the pelvis; chest sub-pivot lets the body curl */}
              <AnimatedG rotation={num(config.torso)} originX={0} originY={0}>
                <Rect x={-12} y={-2} width={24} height={17} rx={8} fill={SHORTS} />
                <Path d="M -8 0 L -11 24 Q -13 30 -12 32 L 12 32 Q 13 30 11 24 L 8 0 Z" fill={BODY} />
                <G x={0} y={28}>
                  <AnimatedG rotation={num(config.chest)} originX={0} originY={0}>
                    <Path d="M -11 0 L -14 30 Q -14 34 -10 34 L 10 34 Q 14 34 14 30 L 11 0 Z" fill={BODY} />
                    <Circle cx={0} cy={32} r={6} fill={BODY} />
                    <Rect x={-4.5} y={30} width={9} height={12} rx={3} fill={BODY_DARK} />
                    <Circle cx={0} cy={42} r={11} fill={HAIR} />
                    <Circle
                      cx={config.faceUp ? -1.5 : 1.5}
                      cy={42.5}
                      r={9.6}
                      fill={BODY}
                    />
                    <Circle
                      cx={config.faceUp ? -5.5 : 5.5}
                      cy={43}
                      r={1.3}
                      fill={HAIR}
                    />
                    {/* far arm behind the torso */}
                    <G x={-3} y={26}>
                      <AnimatedG rotation={armAngle} originX={0} originY={0}>
                        <Rect x={-4} y={0} width={8} height={20} rx={4} fill={BODY_DARK} />
                        <G x={0} y={20}>
                          <AnimatedG rotation={num(config.fore)} originX={0} originY={0}>
                            <Rect x={-3.25} y={0} width={6.5} height={18} rx={3.25} fill={BODY_DARK} />
                            <Circle cx={0} cy={20} r={4} fill={BODY_DARK} />
                          </AnimatedG>
                        </G>
                      </AnimatedG>
                    </G>
                    {/* near arm */}
                    <G x={0} y={26}>
                      <AnimatedG rotation={armAngle} originX={0} originY={0}>
                        <Rect x={-4.25} y={0} width={8.5} height={20} rx={4.25} fill={BODY} />
                        <G x={0} y={20}>
                          <AnimatedG rotation={num(config.fore)} originX={0} originY={0}>
                            <Rect x={-3.25} y={0} width={6.5} height={18} rx={3.25} fill={BODY} />
                            <Circle cx={0} cy={20} r={4} fill={BODY} />
                          </AnimatedG>
                        </G>
                      </AnimatedG>
                    </G>
                  </AnimatedG>
                </G>
              </AnimatedG>

              {/* near leg on top */}
              <G x={0} y={4}>
                <AnimatedG rotation={num(config.leg)} originX={0} originY={0}>
                  <Rect x={-5} y={0} width={10} height={26} rx={5} fill={BODY} />
                  <G x={0} y={26}>
                    <AnimatedG rotation={num(config.shin)} originX={0} originY={0}>
                      <Rect x={-3.75} y={0} width={7.5} height={26} rx={3.75} fill={BODY} />
                      <Rect x={-21} y={20} width={22} height={9} rx={4.5} fill={SHOE} />
                    </AnimatedG>
                  </G>
                </AnimatedG>
              </G>
            </G>
          </AnimatedG>
        </Svg>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Svg width={120} height={190} viewBox="0 0 120 190">
        <Circle cx={60} cy={96} r={52} fill={color} opacity={0.1} />
        <Rect x={42} y={158} width={36} height={5} rx={2.5} fill={lineColor} opacity={0.4} />
        <Rect x={18} y={166} width={84} height={3} rx={1.5} fill={lineColor} opacity={0.45} />
        {config.wall ? (
          <Rect x={96} y={52} width={6} height={114} rx={3} fill={lineColor} opacity={0.55} />
        ) : null}

        <AnimatedG x={num(config.figX)} y={num(config.figY)}>
          {/* upper body pivots at the hip */}
          <G x={60} y={88}>
            <AnimatedG rotation={num(config.upper)} originX={0} originY={0}>
              <Path
                d="M -14 -44 Q -16 -30 -11 -16 L -8 0 L 8 0 L 11 -16 Q 16 -30 14 -44 Q 0 -38 -14 -44 Z"
                fill={BODY}
              />
              <Path
                d="M -9 -34 Q 0 -29 9 -34"
                stroke={BODY_DARK}
                strokeWidth={1.6}
                fill={'none'}
                opacity={0.6}
              />
              <Rect x={-13} y={-4} width={26} height={17} rx={8} fill={SHORTS} />
              <Rect x={-4.5} y={-46} width={9} height={9} rx={3} fill={BODY_DARK} />
              <Circle cx={0} cy={-54} r={11} fill={HAIR} />
              <Circle cx={0} cy={-52.2} r={9.6} fill={BODY} />
              <Circle cx={-4} cy={-54} r={1.3} fill={HAIR} />
              <Circle cx={4} cy={-54} r={1.3} fill={HAIR} />
              {/* arms: upper arm + forearm so elbows bend */}
              <G x={-15} y={-38}>
                <AnimatedG
                  rotation={config.armSpin ? spin : num(config.armL)}
                  originX={0}
                  originY={0}
                >
                  <Circle cx={0} cy={0} r={6} fill={BODY} />
                  <Rect x={-4} y={0} width={8} height={20} rx={4} fill={BODY} />
                  <G x={0} y={20}>
                    <AnimatedG rotation={num(config.foreL)} originX={0} originY={0}>
                      <Rect x={-3.25} y={0} width={6.5} height={18} rx={3.25} fill={BODY} />
                      <Circle cx={0} cy={20} r={4} fill={BODY} />
                    </AnimatedG>
                  </G>
                </AnimatedG>
              </G>
              <G x={15} y={-38}>
                <AnimatedG
                  rotation={config.armSpin ? spin : num(config.armR)}
                  originX={0}
                  originY={0}
                >
                  <Circle cx={0} cy={0} r={6} fill={BODY} />
                  <Rect x={-4} y={0} width={8} height={20} rx={4} fill={BODY} />
                  <G x={0} y={20}>
                    <AnimatedG rotation={num(config.foreR)} originX={0} originY={0}>
                      <Rect x={-3.25} y={0} width={6.5} height={18} rx={3.25} fill={BODY} />
                      <Circle cx={0} cy={20} r={4} fill={BODY} />
                    </AnimatedG>
                  </G>
                </AnimatedG>
              </G>
            </AnimatedG>
          </G>

          {/* legs: thigh + shin so knees bend */}
          <G x={52} y={90}>
            <AnimatedG rotation={num(config.legL)} originX={0} originY={0}>
              <Rect x={-5} y={0} width={10} height={26} rx={5} fill={BODY} />
              <G x={0} y={26}>
                <AnimatedG rotation={num(config.shinL)} originX={0} originY={0}>
                  <Rect x={-3.75} y={0} width={7.5} height={26} rx={3.75} fill={BODY} />
                  <Rect x={-8} y={21} width={16} height={9} rx={4.5} fill={SHOE} />
                </AnimatedG>
              </G>
            </AnimatedG>
          </G>
          <G x={68} y={90}>
            <AnimatedG rotation={num(config.legR)} originX={0} originY={0}>
              <Rect x={-5} y={0} width={10} height={26} rx={5} fill={BODY} />
              <G x={0} y={26}>
                <AnimatedG rotation={num(config.shinR)} originX={0} originY={0}>
                  <Rect x={-3.75} y={0} width={7.5} height={26} rx={3.75} fill={BODY} />
                  <Rect x={-8} y={21} width={16} height={9} rx={4.5} fill={SHOE} />
                </AnimatedG>
              </G>
            </AnimatedG>
          </G>
        </AnimatedG>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    height: 200,
    justifyContent: 'flex-end',
    width: '100%',
  },
});
