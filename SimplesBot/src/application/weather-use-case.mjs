// Use case погоды: валидирует город и вызывает адаптер Open-Meteo.
import { weatherApiClient } from "../adapters/weather-api-client.mjs";

const fail = (code, message) => Object.assign(new Error(message), { code });

export const weatherUseCase = {
  // Ограничение длины, чтобы не отправлять в геокодер бессмысленный ввод.
  maxCityLength: 100,

  async getWeather(city) {
    // Убираем пробелы по краям: "/weather  Минск " тоже должен работать.
    const normalizedCity = (city ?? "").trim();

    // Пустой город — хендлер покажет подсказку с примером.
    if (!normalizedCity) {
      throw fail("CITY_REQUIRED", "city is required");
    }

    if (normalizedCity.length > this.maxCityLength) {
      throw fail("INVALID_CITY", "city is too long");
    }

    // Адаптер вернёт данные либо Error с машинным кодом.
    return weatherApiClient.getCurrentWeather(normalizedCity);
  },
};

