import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme/useTheme';

type ProgressRingProps = PropsWithChildren<{
  progress: number;
  size?: number;
  strokeWidth?: number;
  accessibilityLabel: string;
}>;

export function ProgressRing({
  progress,
  size = 120,
  strokeWidth = 12,
  accessibilityLabel,
  children,
}: ProgressRingProps) {
  const theme = useTheme();
  const boundedProgress = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(boundedProgress * 100) }}
      accessible
      style={{ height: size, width: size }}
    >
      <Svg height={size} width={size}>
        <Circle
          cx={center}
          cy={center}
          fill="none"
          r={radius}
          stroke={theme.colors.surfaceMuted}
          strokeWidth={strokeWidth}
        />
        {boundedProgress > 0 ? (
          <Circle
            cx={center}
            cy={center}
            fill="none"
            origin={`${center}, ${center}`}
            r={radius}
            rotation={-90}
            stroke={theme.colors.accent}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - boundedProgress)}
            strokeLinecap="round"
            strokeWidth={strokeWidth}
          />
        ) : null}
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    justifyContent: 'center',
  },
});
