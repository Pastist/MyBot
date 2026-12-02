// Хендлер /convert: разбирает аргументы, форматирует ответ и сообщения об ошибках.
import { convertUseCase } from "../../application/convert-use-case.mjs";

// Подсказка формата, если аргументов не хватает.
const USAGE_HINT = "Напишите сумму и валюту одним сообщением, например: 100 EUR";

// Округляет число до указанного количества знаков после запятой.
function formatNumber(value, decimals = 2) {
  const divisor = 10 ** decimals;
  return String(Math.round(value * divisor) / divisor);
}

// Сопоставляет машинный код ошибки с текстом для пользователя.
function describeError(error, currency) {
  const errors = {
    INVALID_AMOUNT: "Сумма должна быть положительным числом, например: 100 EUR",
    INVALID_CURRENCY: "Код валюты — три латинские буквы, например: 100 EUR",
    UNSUPPORTED_CURRENCY: `ЦБ РФ не публикует курс валюты ${String(currency ?? "").toUpperCase()}. Попробуйте USD, EUR, CNY или BYN.`,
  };

  return errors[error.code] ?? "Сервис курсов ЦБ РФ сейчас недоступен. Попробуйте позже.";
}

export async function handleConvert(args) {
  // Нужны и сумма, и код валюты.
  if (args.length < 2) {
    return USAGE_HINT;
  }

  // Разрешаем запятую как десятичный разделитель: "100,5".
  const amount = Number(args[0].replace(",", "."));
  const currency = args[1];

  try {
    const result = await convertUseCase.convert({ amount, currency });

    // Уже доллары: пересчёт не нужен.
    if (result.currency === "USD") {
      return `💵 ${formatNumber(result.amount)} USD — сумма уже в долларах.`;
    }

    return [
      `💱 ${formatNumber(result.amount)} ${result.currency} = ${formatNumber(result.result)} USD`,
      // Для курса показываем больше знаков: 0.012 USD иначе выглядит как 0.01.
      `Курс ЦБ РФ: 1 ${result.currency} = ${formatNumber(result.rate, 4)} USD.`,
    ].join("\n");
  } catch (error) {
    // Логируем причину, пользователю отдаём понятный текст.
    console.error("convert command failed:", error.code ?? "unknown", error.message);
    return describeError(error, currency);
  }
}


