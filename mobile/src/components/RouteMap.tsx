import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { useTheme } from '@/theme/useTheme';

export type RoutePoint = {
  latitude: number;
  longitude: number;
};

export function RouteMap({
  backgroundColor,
  height = 140,
  points,
  strokeColor,
}: {
  backgroundColor?: string;
  height?: number;
  points: RoutePoint[];
  strokeColor?: string;
}) {
  const theme = useTheme();

  if (points.length < 2) {
    return null;
  }

  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = Math.max(1e-9, maxLat - minLat);
  const lngSpan = Math.max(1e-9, maxLng - minLng);
  const pad = 14;
  const w = 300;
  const h = 120;

  const project = (p: RoutePoint) => ({
    x: pad + ((p.longitude - minLng) / lngSpan) * (w - pad * 2),
    y: pad + (1 - (p.latitude - minLat) / latSpan) * (h - pad * 2),
  });

  const projected = points.map(project);
  const polylinePoints = projected.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const start = projected[0];
  const end = projected[projected.length - 1];

  return (
    <View
      accessibilityLabel={`Route with ${points.length} GPS points`}
      style={[styles.frame, { backgroundColor: backgroundColor ?? theme.colors.surfaceMuted, height }]}
    >
      <Svg height="100%" viewBox={`0 0 ${w} ${h}`} width="100%">
        <Polyline
          fill="none"
          points={polylinePoints}
          stroke={strokeColor ?? theme.colors.primaryText}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={4}
        />
        <Circle cx={start.x} cy={start.y} fill={theme.colors.success} r={5} />
        <Circle cx={end.x} cy={end.y} fill={theme.colors.danger} r={5} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
  },
});
