# SimplesBot — Telegram-бот с погодой и курсами валют

Учебный бот на Node.js (ESM) + Hono: работает через Telegram webhook, туннель CloudPub и три слоя — `presentation → application → adapters`.

## Команды

| Команда | Что делает |
|---|---|
| `/start` | приветствие и список команд |
| `/weather <город>` | текущая погода в городе (Open-Meteo) |
| `/convert <сумма> <валюта>` | переводит сумму в USD по официальному курсу ЦБ РФ |

Список команд регистрируется в меню бота при старте (`setMyCommands`): они доступны по кнопке «Меню» у поля ввода и в автодополнении при наборе `/`.

Примеры:

```text
/weather Минск
/convert 100 EUR
/convert 100,5 eur
```

Если ввести команду неверно, указать неизвестный город или валюту, либо внешний сервис не ответит — бот присылает понятное сообщение и не падает.

Если отправить `/weather` или `/convert` без аргументов, бот попросит данные и примет следующим сообщением город или сумму с валютой — саму команду повторять не нужно. Ожидание сбрасывается новой командой или через 10 минут.

## Настройка

`token.mjs` в корне репозитория (в git не попадает — см. `.gitignore`):

```js
export const TELEGRAM_TOKEN = "…";
export const WEBHOOK_SECRET = "…";
```

Ключи внешних API не нужны: Open-Meteo и ЦБ РФ работают без регистрации.

## Запуск

```powershell
cd SimplesBot
npm install
npm start        # http://localhost:3002 + setWebhook
npm run tunnel   # в отдельном терминале: clo run
```

`index.mjs` при старте регистрирует webhook `https://<туннель>/telegram/webhook`. Если CloudPub выдал другой домен — обновите `webhookUrl` в `index.mjs`.

## Структура

```text
src/
├── presentation/  # Hono-роутинг, разбор команд, тексты ответов (handlers/)
├── application/   # use cases: валидация входа, сценарии, вызов адаптеров
└── adapters/      # HTTP к Telegram/Open-Meteo, XML ЦБ РФ, проверка response.ok
```

- адаптеры не формируют текст для пользователя — возвращают данные или `Error` с полем `code`;
- тексты ответов и подсказки об ошибках живут в `presentation/handlers`;
- `fetch` не бросает исключение на 4xx/5xx, поэтому каждый адаптер сам проверяет `response.ok` и разбирает тело ошибки.

## Источники данных и ограничения

- **Open-Meteo** — без ключа. Сначала геокодинг `geocoding-api.open-meteo.com/v1/search?language=ru` (название → координаты), затем `api.open-meteo.com/v1/forecast?current=…&timezone=auto`. Если город не найден, бот просит уточнить название; WMO-коды погоды превращаются в русские описания в хендлере.
- **ЦБ РФ** — официальные курсы из `https://www.cbr.ru/scripts/XML_daily.asp` (XML в windows-1251, обновление раз в день). Для декодирования и разбора используется пакет `central-bank-russia`; поверх него адаптер делает preflight `HEAD` с проверкой `response.ok` и таймаутом. RUB поддерживается: пересчёт идёт через рубль (`rate = rateFrom / rateUSD`), поэтому работают, например, `1000 RUB` и `100 EUR`.
- Курс в ответе `/convert` — официальный курс ЦБ РФ.

## C4

Диаграммы лежат в `docs/c4` (context, container, component, deployment). Рендер: расширение PlantUML в VS Code (нужна Java) либо `java -jar plantuml.jar -tsvg docs/c4/*.puml`.
