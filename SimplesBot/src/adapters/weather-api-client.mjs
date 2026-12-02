// Адаптер Open-Meteo: геокодинг города и текущая погода. Тексты не формирует.
const REQUEST_TIMEOUT_MS = 8000;

// Создаёт Error с машинным кодом, чтобы хендлер мог показать понятный текст.
const fail = (code, message) => Object.assign(new Error(message), { code });

// Общий запрос с таймаутом: сеть может зависнуть, а JSON — не прийти.
async function requestJson(url) {
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error) {
    throw fail("WEATHER_UNAVAILABLE", `weather request failed: ${error.message}`);
  }

  const data = await response.json().catch(() => null);
  return { response, data };
}

// Ответ не-2xx или 429: превращаем в код, который понимает use case/хендлер.
function toWeatherError(response, data) {
  if (response.status === 429) {
    return fail("WEATHER_QUOTA", "Open-Meteo rate limit exceeded");
  }

  return fail("WEATHER_UNAVAILABLE", data?.reason ?? `HTTP ${response.status}`);
}

export const weatherApiClient = {
  geocodingUrl: "https://geocoding-api.open-meteo.com/v1/search",
  forecastUrl: "https://api.open-meteo.com/v1/forecast",

  // Два шага Open-Meteo: сначала название города → координаты, затем прогноз.
  async getCurrentWeather(city) {
    const place = await this.findCity(city);
    const current = await this.getCurrentForecast(place);

    return {
      location: {
        name: place.name,
        country: place.country ?? place.country_code,
      },
      current: {
        temperature: current.temperature_2m,
        feelsLike: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        windSpeed: current.wind_speed_10m,
        // Числовой WMO-код: расшифровывается в weather-handler.
        weatherCode: current.weather_code,
        time: current.time,
      },
    };
  },

  // Ищет город по названию; language=ru даёт русские названия и страну.
  async findCity(city) {
    const url =
      `${this.geocodingUrl}?name=${encodeURIComponent(city)}` +
      `&count=1&language=ru&format=json`;

    const { response, data } = await requestJson(url);

    if (!response.ok || data?.error) {
      throw toWeatherError(response, data);
    }

    const place = data?.results?.[0];

    // Пустой results означает, что геокодер не знает такой город.
    if (!place) {
      throw fail("CITY_NOT_FOUND", `no location found for "${city}"`);
    }

    return place;
  },

  // Запрашивает только нужные current-поля; timezone=auto даёт местное время.
  async getCurrentForecast(place) {
    const url =
      `${this.forecastUrl}?latitude=${encodeURIComponent(place.latitude)}` +
      `&longitude=${encodeURIComponent(place.longitude)}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
      `&timezone=auto`;

    const { response, data } = await requestJson(url);

    if (!response.ok || data?.error) {
      throw toWeatherError(response, data);
    }

    if (!data?.current) {
      throw fail("WEATHER_UNAVAILABLE", "unexpected response shape");
    }

    return data.current;
  },
};


