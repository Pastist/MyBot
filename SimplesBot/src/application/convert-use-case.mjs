// Use case конвертации: пересчитывает сумму в USD по курсам ЦБ РФ.
import { cbrApiClient } from "../adapters/cbr-api-client.mjs";

const TARGET_CURRENCY = "USD";

const fail = (code, message) => Object.assign(new Error(message), { code });

export const convertUseCase = {
  async convert({ amount, currency }) {
    // Сумма должна быть положительным конечным числом.
    if (!Number.isFinite(amount) || amount <= 0) {
      throw fail("INVALID_AMOUNT", "amount must be a positive number");
    }

    // Код валюты — три латинские буквы, регистр не важен.
    const currencyCode = (currency ?? "").trim().toUpperCase();

    if (!/^[A-Z]{3}$/.test(currencyCode)) {
      throw fail("INVALID_CURRENCY", "currency must be a three-letter code");
    }

    // USD → USD: курс 1, внешний API не нужен.
    if (currencyCode === TARGET_CURRENCY) {
      return {
        amount,
        currency: currencyCode,
        rate: 1,
        result: amount,
      };
    }

    // Курсы ЦБ — «рублей за единицу», поэтому кросс-курс = fromRate / toRate.
    const { rates } = await cbrApiClient.getRates();
    const fromRate = rates[currencyCode];
    const toRate = rates[TARGET_CURRENCY];

    // Если ЦБ не публикует валюту, хендлер объяснит это пользователю.
    if (!Number.isFinite(fromRate)) {
      throw fail("UNSUPPORTED_CURRENCY", `CBR does not publish ${currencyCode}`);
    }

    const rate = fromRate / toRate;

    return {
      amount,
      currency: currencyCode,
      rate,
      // Округляем результат до копеек.
      result: Math.round(amount * rate * 100) / 100,
    };
  },
};


