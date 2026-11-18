import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline as SvgPolyline } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/useTheme';

export type RoutePoint = {
  latitude: number;
  longitude: number;
};

const TILE_PX = 256;
const TILE_URL = 'https://basemaps.cartocdn.com/light_all';
const TILE_HEADERS = { 'User-Agent': 'HealthSync/1.0 (https://healthsync.petcareplus.tech)' };
const MIN_ZOOM = 5;
const MAX_ZOOM = 18;
const GRID_STEP = 20;
const MAP_PAD = 18;

function lonToTileX(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * 2 ** zoom;
}

function latToTileY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** zoom;
}

function fitZoom(
  minLng: number,
  minLat: number,
  maxLng: number,
  maxLat: number,
  width: number,
  height: number,
): number {
  for (let z = MAX_ZOOM; z > MIN_ZOOM; z -= 1) {
    const spanX = (lonToTileX(maxLng, z) - lonToTileX(minLng, z)) * TILE_PX;
    const spanY = (latToTileY(minLat, z) - latToTileY(maxLat, z)) * TILE_PX;

    if (spanX <= width - MAP_PAD * 2 && spanY <= height - MAP_PAD * 2) {
      return z;
    }
  }

  return MIN_ZOOM;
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
  const [width, setWidth] = useState(0);

  if (points.length < 2) {
    return null;
  }

  const start = points[0];
  const end = points[points.length - 1];
  const lineColor = strokeColor ?? theme.colors.primaryText;
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  if (useRealMap) {
    const zoom = width > 0 ? fitZoom(minLng, minLat, maxLng, maxLat, width, height) : 0;
    const centerX = width > 0 ? (lonToTileX(minLng, zoom) + lonToTileX(maxLng, zoom)) / 2 : 0;
    const centerY = width > 0 ? (latToTileY(minLat, zoom) + latToTileY(maxLat, zoom)) / 2 : 0;
    const maxTile = 2 ** zoom - 1;
    const tiles: { key: string; tx: number; ty: number }[] = [];

    if (width > 0) {
      const xStart = Math.max(0, Math.floor(centerX - width / 2 / TILE_PX));
      const xEnd = Math.min(maxTile, Math.floor(centerX + width / 2 / TILE_PX));
      const yStart = Math.max(0, Math.floor(centerY - height / 2 / TILE_PX));
      const yEnd = Math.min(maxTile, Math.floor(centerY + height / 2 / TILE_PX));

      for (let tx = xStart; tx <= xEnd; tx += 1) {
        for (let ty = yStart; ty <= yEnd; ty += 1) {
          tiles.push({ key: `${zoom}/${tx}/${ty}`, tx, ty });
        }
      }
    }

    const toPx = (p: RoutePoint) => ({
      x: (lonToTileX(p.longitude, zoom) - centerX) * TILE_PX + width / 2,
      y: (latToTileY(p.latitude, zoom) - centerY) * TILE_PX + height / 2,
    });

    const polyline = points
      .map((p) => {
        const q = toPx(p);
        return `${q.x.toFixed(1)},${q.y.toFixed(1)}`;
      })
      .join(' ');
    const s = toPx(start);
    const e = toPx(end);

    return (
      <View
        accessibilityLabel={`Route map with ${points.length} GPS points`}
        onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}
        style={[
          styles.frame,
          { backgroundColor: backgroundColor ?? theme.colors.surfaceMuted, height },
        ]}
      >
        {width > 0 ? (
          <>
            {tiles.map((tile) => (
              <Image
                cachePolicy="disk"
                key={tile.key}
                source={{ headers: TILE_HEADERS, uri: `${TILE_URL}/${tile.key}.png` }}
                style={[
                  styles.tile,
                  {
                    left: (tile.tx - centerX) * TILE_PX + width / 2,
                    top: (tile.ty - centerY) * TILE_PX + height / 2,
                  },
                ]}
              />
            ))}
            <Svg height={height} style={StyleSheet.absoluteFill} width={width}>
              <SvgPolyline
                fill="none"
                points={polyline}
                stroke={lineColor}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={5}
              />
              <Circle cx={s.x} cy={s.y} fill={theme.colors.success} r={6} />
              {live ? (
                <>
                  <Circle
                    cx={e.x}
                    cy={e.y}
                    fill="#2563EB"
                    r={8}
                    stroke="#FFFFFF"
                    strokeWidth={3}
                  />
                </>
              ) : (
                <Circle cx={e.x} cy={e.y} fill={theme.colors.danger} r={6} />
              )}
            </Svg>
            <AppText style={styles.attribution} variant="caption">
              © OSM · CARTO
            </AppText>
          </>
        ) : null}
      </View>
    );
  }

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
  attribution: {
    bottom: 3,
    color: '#334155',
    fontSize: 9,
    position: 'absolute',
    right: 5,
  },
  frame: {
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
  },
  tile: {
    height: TILE_PX,
    position: 'absolute',
    width: TILE_PX,
  },
});
