import Constants from 'expo-constants';
import { useEffect, useRef } from 'react';
import type MapView from 'react-native-maps';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline as SvgPolyline } from 'react-native-svg';

import { useTheme } from '@/theme/useTheme';

export type RoutePoint = {
  latitude: number;
  longitude: number;
};

const EDGE_PADDING = { top: 24, right: 24, bottom: 24, left: 24 };
const GRID_STEP = 20;

// Expo Go does not bundle the native maps module, so it is loaded lazily.
type MapsModule = typeof import('react-native-maps');
let maps: MapsModule | null = null;

if (Constants.appOwnership !== 'expo') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    maps = require('react-native-maps') as MapsModule;
  } catch {
    maps = null;
  }
}

export function RouteMap({
  backgroundColor,
  gridColor,
  height = 140,
  live = false,
  points,
  strokeColor,
  useRealMap = false,
}: {
  backgroundColor?: string;
  gridColor?: string;
  height?: number;
  live?: boolean;
  points: RoutePoint[];
  strokeColor?: string;
  useRealMap?: boolean;
}) {
  const theme = useTheme();
  const mapRef = useRef<MapView | null>(null);
  const pointCount = points.length;

  useEffect(() => {
    if (live && pointCount >= 2) {
      mapRef.current?.fitToCoordinates(points, {
        animated: false,
        edgePadding: EDGE_PADDING,
      });
    }
  }, [live, pointCount, points]);

  if (points.length < 2) {
    return null;
  }

  const start = points[0];
  const end = points[points.length - 1];
  const NativeMap = maps?.default;

  if (useRealMap && NativeMap && maps) {
    const { Marker, Polyline, UrlTile } = maps;

    return (
      <View
        accessibilityLabel={`Route map with ${points.length} GPS points`}
        style={[styles.frame, { backgroundColor: backgroundColor ?? theme.colors.surfaceMuted, height }]}
      >
        <NativeMap
          initialRegion={{
            latitude: start.latitude,
            longitude: start.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          loadingEnabled
          loadingIndicatorColor={theme.colors.primary}
          mapType="standard"
          onMapReady={() => {
            mapRef.current?.fitToCoordinates(points, {
              animated: false,
              edgePadding: EDGE_PADDING,
            });
          }}
          pitchEnabled={false}
          ref={mapRef}
          rotateEnabled={false}
          scrollEnabled={false}
          style={StyleSheet.absoluteFill}
          toolbarEnabled={false}
          zoomControlEnabled={false}
          zoomEnabled={false}
          zoomTapEnabled={false}
        >
          <UrlTile maximumZ={19} tileSize={256} urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Polyline
            coordinates={points}
            lineCap="round"
            lineJoin="round"
            strokeColor={strokeColor ?? theme.colors.primaryText}
            strokeWidth={5}
          />
          <Marker coordinate={start} pinColor={theme.colors.success} title="Start" />
          {live ? (
            <Marker anchor={{ x: 0.5, y: 0.5 }} coordinate={end} title="You are here">
              <View style={[styles.currentDot, { borderColor: theme.colors.surface }]} />
            </Marker>
          ) : (
            <Marker coordinate={end} pinColor={theme.colors.danger} title="Finish" />
          )}
        </NativeMap>
      </View>
    );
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
  const s = projected[0];
  const e = projected[projected.length - 1];

  return (
    <View
      accessibilityLabel={`Route with ${points.length} GPS points`}
      style={[styles.frame, { backgroundColor: backgroundColor ?? theme.colors.surfaceMuted, height }]}
    >
      <Svg height="100%" viewBox={`0 0 ${w} ${h}`} width="100%">
        {Array.from({ length: Math.floor(w / GRID_STEP) + 1 }, (_, i) => (
          <Line key={`v${i}`} stroke={gridColor ?? theme.colors.border} strokeWidth={1} x1={i * GRID_STEP} x2={i * GRID_STEP} y1={0} y2={h} />
        ))}
        {Array.from({ length: Math.floor(h / GRID_STEP) + 1 }, (_, i) => (
          <Line key={`h${i}`} stroke={gridColor ?? theme.colors.border} strokeWidth={1} x1={0} x2={w} y1={i * GRID_STEP} y2={i * GRID_STEP} />
        ))}
        <SvgPolyline
          fill="none"
          points={polylinePoints}
          stroke={strokeColor ?? theme.colors.primaryText}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={4}
        />
        <Circle cx={s.x} cy={s.y} fill={theme.colors.success} r={5} />
        <Circle cx={e.x} cy={e.y} fill={theme.colors.danger} r={5} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  currentDot: {
    backgroundColor: '#2563EB',
    borderRadius: 9,
    borderWidth: 3,
    height: 18,
    width: 18,
  },
  frame: {
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
  },
});
