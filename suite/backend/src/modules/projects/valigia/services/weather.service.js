const OPEN_METEO_GEOCODE = 'https://geocoding-api.open-meteo.com/v1/search';
const OPEN_METEO_FORECAST = 'https://api.open-meteo.com/v1/forecast';
const WEATHER_TIMEOUT_MS = process.env.NODE_ENV === 'test'
  ? 250
  : Number(process.env.WEATHER_TIMEOUT_MS || 5000);

const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);

function fetchWeather(url) {
  return fetch(url, { signal: AbortSignal.timeout(WEATHER_TIMEOUT_MS) });
}

function toISODate(value) {
  if (!value) return new Date().toISOString().slice(0, 10);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function addDaysISO(start, days) {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.max(0, Number(days || 1) - 1));
  return d.toISOString().slice(0, 10);
}

async function getCoordinates(city) {
  const url = `${OPEN_METEO_GEOCODE}?name=${encodeURIComponent(city)}&count=1&language=it&format=json`;
  const res = await fetchWeather(url);
  if (!res.ok) throw new Error('Geocoding meteo non disponibile');
  const data = await res.json();
  const place = data?.results?.[0];
  if (!place) return null;
  return { latitude: place.latitude, longitude: place.longitude, name: place.name, country: place.country };
}

export async function getTripWeather(answers = {}) {
  const city = String(answers.destinationCity || '').trim();
  if (!city) return null;
  if (process.env.NODE_ENV === 'test' && process.env.E2E_ALLOW_EXTERNAL_WEATHER !== 'true') return null;

  const place = await getCoordinates(city);
  if (!place) return null;

  const start = toISODate(answers.startDate);
  const end = addDaysISO(start, answers.days || 1);
  const url = `${OPEN_METEO_FORECAST}?latitude=${place.latitude}&longitude=${place.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${start}&end_date=${end}`;
  const res = await fetchWeather(url);
  if (!res.ok) throw new Error('Forecast meteo non disponibile');
  const data = await res.json();
  const daily = data?.daily || {};
  const codes = daily.weather_code || [];
  const max = daily.temperature_2m_max || [];
  const min = daily.temperature_2m_min || [];
  const pop = daily.precipitation_probability_max || [];

  const rain = codes.some((c) => RAIN_CODES.has(Number(c)) || SNOW_CODES.has(Number(c))) || pop.some((p) => Number(p) >= 45);
  const hot = max.some((t) => Number(t) >= 28);
  const cold = min.some((t) => Number(t) <= 8) || codes.some((c) => SNOW_CODES.has(Number(c)));

  return {
    provider: 'Open-Meteo',
    place,
    startDate: start,
    endDate: end,
    flags: { rain, hot, cold },
    summary: `${place.name}${place.country ? ', ' + place.country : ''}: ${rain ? 'possibile pioggia' : 'precipitazioni non rilevanti'}, ${hot ? 'caldo' : cold ? 'freddo' : 'temperature miti'}`,
    daily: (daily.time || []).map((date, i) => ({
      date,
      weatherCode: codes[i],
      maxTemp: max[i],
      minTemp: min[i],
      precipitationProbability: pop[i],
    })),
  };
}

export async function enrichAnswersWithWeather(answers = {}) {
  try {
    const weatherInfo = await getTripWeather(answers);
    if (!weatherInfo) return { answers, weatherInfo: null };
    return {
      answers: {
        ...answers,
        weather: {
          ...(answers.weather || {}),
          ...weatherInfo.flags,
        },
      },
      weatherInfo,
    };
  } catch (error) {
    return { answers, weatherInfo: { provider: 'Open-Meteo', error: error.message } };
  }
}
