import { cbrApiClient } from "../adapters/cbr-api-client.mjs";

const TARGET_CURRENCY = "USD";

const fail = (code, message) => Object.assign(new Error(message), { code });

export const convertUseCase = {
  async convert({ amount, currency }) {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw fail("INVALID_AMOUNT", "amount must be a positive number");
    }

    const currencyCode = (currency ?? "").trim().toUpperCase();

    if (!/^[A-Z]{3}$/.test(currencyCode)) {
      throw fail("INVALID_CURRENCY", "currency must be a three-letter code");
    }

    if (currencyCode === TARGET_CURRENCY) {
      return {
        amount,
        currency: currencyCode,
        rate: 1,
        result: amount,
      };
    }

    const { rates } = await cbrApiClient.getRates();
    const fromRate = rates[currencyCode];
    const toRate = rates[TARGET_CURRENCY];

    if (!Number.isFinite(fromRate)) {
      throw fail("UNSUPPORTED_CURRENCY", `CBR does not publish ${currencyCode}`);
    }

    const rate = fromRate / toRate;

    return {
      amount,
      currency: currencyCode,
      rate,
      result: Math.round(amount * rate * 100) / 100,
    };
  },
};

