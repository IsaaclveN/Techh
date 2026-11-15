import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

import { HEIGHT, scene, stillAt, VARIANTS, WIDTH } from './exerciseFigure';
import type { Prim, Variant } from './exerciseFigure';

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

function Shape({ prim }: { prim: Prim }) {
  switch (prim.k) {
    case 'line':
      return (
        <Line
          x1={prim.a.x}
          y1={prim.a.y}
          x2={prim.b.x}
          y2={prim.b.y}
          stroke={prim.c}
          strokeWidth={prim.w}
          strokeLinecap="round"
          opacity={prim.o}
        />
      );
    case 'dot':
      return <Circle cx={prim.p.x} cy={prim.p.y} r={prim.r} fill={prim.c} opacity={prim.o} />;
    case 'oval':
      return <Ellipse cx={prim.p.x} cy={prim.p.y} rx={prim.rx} ry={prim.ry} fill={prim.c} opacity={prim.o} />;
    case 'rect':
      return (
        <Rect x={prim.x} y={prim.y} width={prim.w} height={prim.h} rx={prim.r} fill={prim.c} opacity={prim.o} />
      );
    default:
      return (
        <Path
          d={prim.d}
          fill={prim.c ?? 'none'}
          stroke={prim.s ?? 'none'}
          strokeWidth={prim.w}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={prim.o}
        />
      );
  }
}

type ExerciseDemoProps = {
  name: string;
  color: string;
  lineColor: string;
  accentColor?: string;
  backgroundColor?: string;
};

export function ExerciseDemo({ name, color, lineColor, accentColor, backgroundColor }: ExerciseDemoProps) {
  const variant = variantForName(name);
  const { ms } = VARIANTS[variant];
  const [t, setT] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setStill);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (still) {
      setT(stillAt(variant));

      return;
    }

    const started = Date.now();
    let frame = requestAnimationFrame(function tick() {
      setT(((Date.now() - started) % ms) / ms);
      frame = requestAnimationFrame(tick);
    });

    return () => cancelAnimationFrame(frame);
  }, [ms, still, variant]);

  const prims = scene(variant, t, { color, line: lineColor, accent: accentColor, bg: backgroundColor });

  return (
    <View style={styles.container}>
      <Svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {prims.map((prim, index) => (
          <Shape key={index} prim={prim} />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    height: HEIGHT,
    justifyContent: 'flex-end',
    width: '100%',
  },
});
