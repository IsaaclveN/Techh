import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { StatusPill } from '@/components/StatusPill';
import {
  buildWeatherUrl,
  outdoorVerdict,
  parseWeatherResponse,
  weatherCondition,
  type CurrentWeather,
} from '@/health/weather';
import { useTheme } from '@/theme/useTheme';

const toneIcon = { success: 'check-circle', warning: 'alert', danger: 'alert-circle' } as const;

export function WeatherCard() {
  const theme = useTheme();
  const [weather, setWeather] = useState<CurrentWeather | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();

        if (status !== 'granted') {
          return;
        }

        const position = await Location.getLastKnownPositionAsync();

        if (!position) {
          return;
        }

        const response = await fetch(
          buildWeatherUrl(position.coords.latitude, position.coords.longitude),
        );

        if (!response.ok) {
          return;
        }

        const parsed = parseWeatherResponse(await response.json());

        if (!cancelled && parsed) {
          setWeather(parsed);
        }
      } catch {
        // Weather is a nice-to-have; failures simply hide the card.
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!weather) {
    return (
      <Card style={styles.card}>
        <View style={styles.row}>
          <MaterialCommunityIcons
            color={theme.colors.muted}
            name="weather-cloudy-clock"
            size={28}
          />
          <View style={{ flex: 1 }}>
            <AppText variant="subtitle">Weather unavailable</AppText>
            <AppText muted variant="caption">
              Turn on location and check your connection.
            </AppText>
          </View>
        </View>
      </Card>
    );
  }

  const condition = weatherCondition(weather.weatherCode);
  const verdict = outdoorVerdict(weather);

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: theme.colors.primarySurface }]}>
          <MaterialCommunityIcons
            color={theme.colors.primaryText}
            name={condition.icon as never}
            size={26}
          />
        </View>
        <View style={styles.text}>
          <AppText numberOfLines={1} variant="subtitle">
            {Math.round(weather.temperatureC)}° · {condition.label}
          </AppText>
          {weather.windKmh > 0 ? (
            <AppText muted variant="caption">
              Wind {Math.round(weather.windKmh)} km/h
            </AppText>
          ) : null}
        </View>
        <StatusPill icon={toneIcon[verdict.tone]} label={verdict.headline} tone={verdict.tone} />
      </View>
      <AppText muted variant="caption">
        {verdict.detail}
      </AppText>
      <AppText muted variant="caption">
        Weather from Open-Meteo using your approximate location.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    padding: 16,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
