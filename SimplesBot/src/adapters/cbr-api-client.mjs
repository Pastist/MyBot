import { CBR } from "central-bank-russia";

const REQUEST_TIMEOUT_MS = 8000;

const fail = (code, message) => Object.assign(new Error(message), { code });

const cbr = new CBR(false);

async function withTimeout(promise) {
  let timer;

  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(fail("RATES_UNAVAILABLE", "CBR request timed out")),
      REQUEST_TIMEOUT_MS,
    );
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export const cbrApiClient = {
  async getRates() {
    let currencies;
    try {
      await withTimeout(cbr.refresh());
      currencies = await cbr.getCurrencies();
    } catch (error) {
      throw fail("RATES_UNAVAILABLE", `CBR rates request failed: ${error.message}`);
    }

    const rates = { RUB: 1 };

    for (const currency of currencies) {
      if (Number.isFinite(currency.course)) {
        rates[currency.code] = currency.course;
      }
    }

    if (!Number.isFinite(rates.USD)) {
      throw fail("RATES_UNAVAILABLE", "USD rate is missing in CBR response");
    }

    return { rates };
  },
};
