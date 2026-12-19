/**
 * AETHERWX — Open-Meteo Ensemble API module
 *
 * This module fetches the Ensemble API separately from the existing deterministic
 * NWP feeds. It exposes window.AetherEnsemble.fetch() and does not overwrite
 * window.AetherAPI, so it can be integrated without breaking the current API layer.
 *
 * IMPORTANT:
 * - The URL shared in chat was truncated after "dew_po".
 * - This file therefore uses the clearly inferable variables:
 *   temperature_2m, precipitation, dew_point_2m.
 * - The supplied coordinates (31.4387, 74.3117) are used as the default point.
 */

(() => {
  'use strict';

  const BASE_URL = 'https://ensemble-api.open-meteo.com/v1/ensemble';

  const DEFAULT_CONFIG = Object.freeze({
    latitude: 31.4387,
    longitude: 74.3117,
    hourly: [
      'temperature_2m',
      'precipitation',
      'dew_point_2m'
    ],
    timezone: 'Asia/Karachi'
  });

  function buildUrl(options = {}) {
    const config = { ...DEFAULT_CONFIG, ...options };
    const params = new URLSearchParams({
      latitude: String(config.latitude),
      longitude: String(config.longitude),
      hourly: Array.isArray(config.hourly)
        ? config.hourly.join(',')
        : String(config.hourly),
      timezone: config.timezone || 'auto'
    });

    // Optional API parameters can be passed without changing this module.
    const optionalKeys = [
      'models',
      'forecast_days',
      'past_days',
      'cell_selection',
      'temperature_unit',
      'precipitation_unit',
      'wind_speed_unit'
    ];

    for (const key of optionalKeys) {
      if (config[key] !== undefined && config[key] !== null && config[key] !== '') {
        params.set(key, String(config[key]));
      }
    }

    return `${BASE_URL}?${params.toString()}`;
  }

  async function fetchEnsemble(options = {}) {
    const url = buildUrl(options);
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`Open-Meteo Ensemble API error: HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!data || !data.hourly || !Array.isArray(data.hourly.time)) {
      throw new Error('Open-Meteo Ensemble API returned an unexpected response.');
    }

    return {
      status: 'live',
      source: 'Open-Meteo Ensemble API',
      fetchedAt: new Date().toISOString(),
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
      hourlyUnits: data.hourly_units || {},
      hourly: data.hourly,
      raw: data
    };
  }

  window.AetherEnsemble = Object.freeze({
    buildUrl,
    fetch: fetchEnsemble,
    defaults: DEFAULT_CONFIG
  });
})();
