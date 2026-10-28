import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildWeatherUrl,
  outdoorVerdict,
  parseWeatherResponse,
  weatherCondition,
} from '../src/health/weather.ts';

test('weather URL embeds coordinates without credentials', () => {
  const url = buildWeatherUrl(14.5995, 120.9842);

  assert.match(url, /latitude=14\.5995/);
  assert.match(url, /longitude=120\.9842/);
  assert.doesNotMatch(url, /api_key|token/);
});

test('parser returns null on malformed payloads and picks the current hour', () => {
  assert.equal(parseWeatherResponse(null), null);
  assert.equal(parseWeatherResponse({ current: {} }), null);

  const parsed = parseWeatherResponse(
    {
      current: { temperature_2m: 29.4, weather_code: 2, wind_speed_10m: 8.3 },
      hourly: { precipitation_probability: [0, 10, 80] },
    },
    new Date(2026, 9, 27, 2, 30, 0),
  );

  assert.deepEqual(parsed, {
    temperatureC: 29.4,
    weatherCode: 2,
    precipitationProbability: 80,
    windKmh: 8.3,
  });
});

test('verdicts cover storms, rain, heat, and good conditions', () => {
  const base = { weatherCode: 0, precipitationProbability: 0, windKmh: 5 };

  assert.equal(outdoorVerdict({ ...base, temperatureC: 26 }).tone, 'success');
  assert.equal(outdoorVerdict({ ...base, temperatureC: 36 }).tone, 'danger');
  assert.equal(outdoorVerdict({ ...base, temperatureC: 32 }).tone, 'warning');
  assert.equal(outdoorVerdict({ ...base, temperatureC: 26, precipitationProbability: 80 }).tone, 'warning');
  assert.equal(outdoorVerdict({ ...base, temperatureC: 26, weatherCode: 96 }).tone, 'danger');
  assert.equal(weatherCondition(96).label, 'Thunderstorm');
});
