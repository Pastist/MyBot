// Хендлер /weather: формирует текст погоды и понятные сообщения об ошибках.
import { weatherUseCase } from "../../application/weather-use-case.mjs";

// Подсказка, если город не указан.
const USAGE_HINT = "Напишите город одним сообщением, например: Гомель";

// WMO-коды Open-Meteo → русские описания погоды.
const WEATHER_CODES = {
  0: "ясно",
  1: "преимущественно ясно",
  2: "переменная облачность",
  3: "пасмурно",
  45: "туман",
  48: "изморозь и туман",
  51: "слабая морось",
  53: "морось",
  55: "сильная морось",
  56: "слабая ледяная морось",
  57: "ледяная морось",
  61: "слабый дождь",
  63: "дождь",
  65: "сильный дождь",
  66: "слабый ледяной дождь",
  67: "ледяной дождь",
  71: "слабый снегопад",
  73: "снегопад",
  75: "сильный снегопад",
  77: "снежная крупа",
  80: "слабые ливни",
  81: "ливни",
  82: "сильные ливни",
  85: "слабые снежные ливни",
  86: "сильные снежные ливни",
  95: "гроза",
  96: "гроза с градом",
  99: "сильная гроза с градом",
};

// Приводит время Open-Meteo ("2026-12-03T00:00") к виду "03.12.2026 00:00".
function formatLocalTime(time) {
  const [date, clock] = String(time ?? "").replace("T", " ").split(" ");

  if (!date || !clock) {
    return time ?? "";
  }

  const [year, month, day] = date.split("-");
  return `${day}.${month}.${year} ${clock}`;
}

// Сопоставляет машинный код ошибки с текстом для пользователя.
function describeError(error, city) {
  const errors = {
    CITY_REQUIRED: USAGE_HINT,
    INVALID_CITY: "Название города слишком длинное. Попробуйте короче, например: Гомель",
    CITY_NOT_FOUND: `Не нашёл город «${city}». Попробуйте другое название, например: Гомель`,
    WEATHER_QUOTA: "Open-Meteo ограничил частоту запросов. Попробуйте через минуту.",
  };

  return errors[error.code] ?? "Сервис погоды сейчас недоступен. Попробуйте позже.";
}

export async function handleWeather(args) {
  // Город может состоять из нескольких слов: "/weather Нью Йорк".
  const city = args.join(" ").trim();

  // Без города сразу подсказываем формат ввода.
  if (!city) {
    return USAGE_HINT;
  }

  try {
    const { location, current } = await weatherUseCase.getWeather(city);
    // Неизвестный код оставляем без описания, чтобы не показывать мусор.
    const condition = WEATHER_CODES[current.weatherCode] ?? "";

    return [
      `🌤 Погода в городе ${location.name} (${location.country}) сейчас: ${Math.round(current.temperature)} °C${condition ? `, ${condition}` : ""}.`,
      `Ощущается как ${Math.round(current.feelsLike)} °C, влажность ${current.humidity}%, ветер ${Math.round(current.windSpeed)} км/ч.`,
      `Данные на ${formatLocalTime(current.time)} (местное время).`,
    ].join("\n");
  } catch (error) {
    // Логируем причину, пользователю отдаём понятный текст.
    console.error("weather command failed:", error.code ?? "unknown", error.message);
    return describeError(error, city);
  }
}


