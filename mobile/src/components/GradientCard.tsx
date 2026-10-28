import { useState, type PropsWithChildren } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/useTheme';

type GradientCardProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
}>;

export function GradientCard({ children, style }: GradientCardProps) {
  const theme = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;

    setSize((current) =>
      current.width === width && current.height === height ? current : { width, height },
    );
  }

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.heroStart,
          borderRadius: theme.radii.xl,
        },
        theme.elevation.raised,
        { shadowColor: theme.colors.shadow },
        style,
      ]}
    >
      {size.width > 0 ? (
        <Svg height={size.height} pointerEvents="none" style={styles.background} width={size.width}>
          <Defs>
            <LinearGradient id="heroGradient" x1="0" x2="1" y1="0" y2="1">
              <Stop offset="0" stopColor={theme.colors.heroStart} />
              <Stop offset="1" stopColor={theme.colors.heroEnd} />
            </LinearGradient>
          </Defs>
          <Rect fill="url(#heroGradient)" height={size.height} width={size.width} />
          <Circle cx={size.width - 24} cy={-10} fill={theme.colors.heroOverlay} opacity={0.55} r={96} />
          <Circle cx={-10} cy={size.height + 20} fill={theme.colors.heroOverlay} opacity={0.4} r={70} />
        </Svg>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    overflow: 'hidden',
    padding: 20,
  },
  background: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
});
