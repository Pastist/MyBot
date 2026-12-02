import { weatherApiClient } from "../adapters/weather-api-client.mjs";

const fail = (code, message) => Object.assign(new Error(message), { code });

export const weatherUseCase = {
  maxCityLength: 100,

  async getWeather(city) {
    const normalizedCity = (city ?? "").trim();

    if (!normalizedCity) {
      throw fail("CITY_REQUIRED", "city is required");
    }

    if (normalizedCity.length > this.maxCityLength) {
      throw fail("INVALID_CITY", "city is too long");
    }

    return weatherApiClient.getCurrentWeather(normalizedCity);
  },
};
