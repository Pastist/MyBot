// Адаптер ЦБ РФ: официальные курсы валют (XML в windows-1251) через central-bank-russia.
import { CBR } from "central-bank-russia";

const REQUEST_TIMEOUT_MS = 8000;

// Создаёт Error с машинным кодом для use case/хендлера.
const fail = (code, message) => Object.assign(new Error(message), { code });

// Нестрогий режим: неизвестная валюта возвращает undefined, а не бросает исключение.
const cbr = new CBR(false);

// У библиотеки нет таймаута на fetch — ограничиваем ожидание сами.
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
      // refresh() обновляет кэш библиотеки, getCurrencies() отдаёт готовые курсы.
      await withTimeout(cbr.refresh());
      currencies = await cbr.getCurrencies();
    } catch (error) {
      throw fail("RATES_UNAVAILABLE", `CBR rates request failed: ${error.message}`);
    }

    // Курсы ЦБ — «рублей за единицу»; рубль — базовая валюта с курсом 1.
    const rates = { RUB: 1 };

    for (const currency of currencies) {
      if (Number.isFinite(currency.course)) {
        rates[currency.code] = currency.course;
      }
    }

    // Без курса USD пересчёт в доллары невозможен.
    if (!Number.isFinite(rates.USD)) {
      throw fail("RATES_UNAVAILABLE", "USD rate is missing in CBR response");
    }

    return { rates };
  },
};

