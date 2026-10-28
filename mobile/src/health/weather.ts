export type CurrentWeather = {
  temperatureC: number;
  weatherCode: number;
  precipitationProbability: number;
  windKmh: number;
};

export function buildWeatherUrl(latitude: number, longitude: number): string {
  return (
    'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}`
    + '&current=temperature_2m,weather_code,wind_speed_10m'
    + '&hourly=precipitation_probability&forecast_days=1'
  );
}

export function parseWeatherResponse(payload: unknown, now: Date = new Date()): CurrentWeather | null {
  const current = (payload as { current?: Record<string, unknown> })?.current;
  const temperatureC = Number(current?.temperature_2m);
  const weatherCode = Number(current?.weather_code);
  const windKmh = Number(current?.wind_speed_10m);

  if (!Number.isFinite(temperatureC) || !Number.isFinite(weatherCode)) {
    return null;
  }

  const probabilities = (payload as { hourly?: { precipitation_probability?: number[] } })
    ?.hourly?.precipitation_probability;
  const hourIndex = Number.isInteger(now.getHours()) ? now.getHours() : 0;
  const precipitationProbability = Array.isArray(probabilities)
    ? Number(probabilities[hourIndex]) || 0
    : 0;

  return {
    temperatureC,
    weatherCode,
    precipitationProbability,
    windKmh: Number.isFinite(windKmh) ? windKmh : 0,
  };
}

export function weatherCondition(code: number): { label: string; icon: string } {
  if (code === 0 || code === 1) {
    return { label: 'Clear', icon: 'weather-sunny' };
  }

  if (code === 2 || code === 3) {
    return { label: 'Cloudy', icon: 'weather-partly-cloudy' };
  }

  if (code === 45 || code === 48) {
    return { label: 'Foggy', icon: 'weather-fog' };
  }

  if (code >= 95) {
    return { label: 'Thunderstorm', icon: 'weather-lightning-rainy' };
  }

  if (code >= 71 && code <= 77) {
    return { label: 'Snow', icon: 'weather-snowy' };
  }

  return { label: 'Rain likely', icon: 'weather-rainy' };
}

export function outdoorVerdict(weather: CurrentWeather): { tone: 'success' | 'warning' | 'danger'; headline: string; detail: string } {
  if (weather.weatherCode >= 95) {
    return { tone: 'danger', headline: 'Storm warning', detail: 'Thunderstorms reported — stay indoors today.' };
  }

  if (weather.weatherCode >= 51 || weather.precipitationProbability >= 60) {
    return { tone: 'warning', headline: 'Rain likely', detail: 'Bring a jacket or pick an indoor workout instead.' };
  }

  if (weather.temperatureC >= 35) {
    return { tone: 'danger', headline: 'Extreme heat', detail: 'Wait for early morning or evening before heading out.' };
  }

  if (weather.temperatureC >= 31) {
    return { tone: 'warning', headline: 'Hot outside', detail: 'Shorter session and extra water — go early or late.' };
  }

  if (weather.temperatureC < 10) {
    return { tone: 'warning', headline: 'Quite cold', detail: 'Layer up and warm up a bit longer before going out.' };
  }

  return { tone: 'success', headline: 'Great day to move', detail: 'Conditions look good for a walk or jog outside.' };
}
