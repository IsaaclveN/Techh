import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline as SvgPolyline } from 'react-native-svg';

import { useTheme } from '@/theme/useTheme';

export type RoutePoint = {
  latitude: number;
  longitude: number;
};

const GRID_STEP = 20;

export function RouteMap({
  backgroundColor,
  gridColor,
  height = 140,
  live = false,
  points,
  strokeColor,
}: {
  backgroundColor?: string;
  gridColor?: string;
  height?: number;
  live?: boolean;
  points: RoutePoint[];
  strokeColor?: string;
}) {
  const theme = useTheme();

  if (points.length < 2) {
    return null;
  }

  const lineColor = strokeColor ?? theme.colors.primaryText;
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
  const s = projected[0];
  const e = projected[projected.length - 1];

  return (
    <View
      accessibilityLabel={`Route with ${points.length} GPS points`}
      style={[styles.frame, { backgroundColor: backgroundColor ?? theme.colors.surfaceMuted, height }]}
    >
      <Svg height="100%" viewBox={`0 0 ${w} ${h}`} width="100%">
        {Array.from({ length: Math.floor(w / GRID_STEP) + 1 }, (_, i) => (
          <Line
            key={`v${i}`}
            stroke={gridColor ?? theme.colors.border}
            strokeWidth={1}
            x1={i * GRID_STEP}
            x2={i * GRID_STEP}
            y1={0}
            y2={h}
          />
        ))}
        {Array.from({ length: Math.floor(h / GRID_STEP) + 1 }, (_, i) => (
          <Line
            key={`h${i}`}
            stroke={gridColor ?? theme.colors.border}
            strokeWidth={1}
            x1={0}
            x2={w}
            y1={i * GRID_STEP}
            y2={i * GRID_STEP}
          />
        ))}
        <SvgPolyline
          fill="none"
          points={polylinePoints}
          stroke={lineColor}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={4}
        />
        <Circle cx={s.x} cy={s.y} fill={theme.colors.success} r={5} />
        {live ? (
          <Circle cx={e.x} cy={e.y} fill="#2563EB" r={7} stroke="#FFFFFF" strokeWidth={2.5} />
        ) : (
          <Circle cx={e.x} cy={e.y} fill={theme.colors.danger} r={5} />
        )}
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
