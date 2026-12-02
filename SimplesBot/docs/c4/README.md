# C4-диаграммы — SimplesBot

Диаграммы построены по текущему состоянию кода `SimplesBot` (три слоя из `AGENTS.md`: `presentation/`, `application/`, `adapters/` + entry point `index.mjs`).

## Файлы

| Файл | Уровень C4 | Что показывает |
|---|---|---|
| `01-context.puml` | System Context | Пользователь Telegram, бот, Telegram Platform, CloudPub, Open-Meteo и ЦБ РФ |
| `02-container.puml` | Container | HTTP API (Hono), use cases, adapters и конфигурация `token.mjs` внутри одного Node.js-процесса |
| `03-component.puml` | Component | Файлы/объекты проекта и реальные зависимости между ними |
| `04-deployment.puml` | Deployment | Рабочая станция разработчика, Node.js-процесс на порту 3002, CloudPub CLI и внешние сервисы |

## Соответствие коду

- **Presentation**
  - `presentation/telegram-http-app.mjs` — корневой Hono app: `route('/telegram', telegramWebhookRouter)` + `notFound()`;
  - `presentation/telegram-webhook-router.mjs` — `POST /telegram/webhook`, проверка `X-Telegram-Bot-Api-Secret-Token`, разбор команды и диспетчеризация;
  - `presentation/pending-commands.mjs` — состояние «команда ждёт аргумент» (per-chat, TTL);
  - `presentation/handlers/start-handler.mjs` — приветствие и список команд;
  - `presentation/handlers/weather-handler.mjs` — текст ответа `/weather` и сообщения об ошибках;
  - `presentation/handlers/convert-handler.mjs` — текст ответа `/convert` и сообщения об ошибках.
- **Application**
  - `application/echo-message-use-case.mjs` — эхо-ответ с задержкой 5 секунд;
  - `application/weather-use-case.mjs` — валидация города и вызов адаптера погоды;
  - `application/convert-use-case.mjs` — валидация суммы/валюты и расчёт перевода в USD;
  - `application/send-message-use-case.mjs` — отправка сообщения через `telegramApiClient` (используется роутером).
- **Adapters**
  - `adapters/telegram-api-client.mjs` — `setWebhook(url)`, `setMyCommands(commands)`, `getUpdates(offset)`, `sendMessage(chatId, text)`;
  - `adapters/weather-api-client.mjs` — геокодинг и запрос `current` к Open-Meteo, проверка `response.ok`, коды ошибок;
  - `adapters/cbr-api-client.mjs` — курсы ЦБ РФ через `central-bank-russia` + preflight `HEAD` с проверкой `response.ok`, таймаут;
  - `token.mjs` — `TELEGRAM_TOKEN` и `WEBHOOK_SECRET` (лежит в корне репозитория, в git не хранится).
- **Deployment**
  - `package.json`: `npm start` (`node index.mjs`), `prestart` освобождает порт 3002, `npm run tunnel` (`clo run`);
  - приложение слушает порт 3002, наружу ходит в `api.telegram.org`, `geocoding-api.open-meteo.com`, `api.open-meteo.com`, `www.cbr.ru`.

## Текущее состояние (важно для чтения диаграмм)

1. Работает **webhook**: `index.mjs` при старте вызывает `telegramApiClient.setWebhook(...)` и `setMyCommands(...)` с меню команд (`/start`, `/weather`, `/convert`).
2. Команды `/start`, `/weather`, `/convert` разбираются в `telegramWebhookRouter`, обрабатываются хендлерами и use case'ами; ошибки внешних API превращаются в понятные сообщения.
3. Текстовое сообщение без команды по-прежнему обрабатывает `echoMessageUseCase` (эхо с задержкой 5 с).
4. `deleteWebhook`/`getUpdates` в текущем коде не используются: при активном webhook Telegram отвечает `409 Conflict` на `getUpdates`.
5. Если `/weather` или `/convert` отправлены без аргументов, роутер запоминает команду для чата (10 минут), отвечает текстовой подсказкой и следующий текст обрабатывает как аргументы этой команды. Ожидание сбрасывается новой командой.

## Как отрендерить

### VS Code
Установить расширение **PlantUML** (`jebbs.plantuml`), открыть `.puml` и нажать `Alt+D` (preview) или выполнить `PlantUML: Export Current Diagram` для PNG/SVG. Для локального рендера нужна Java (JRE).

### CLI
```bash
java -jar plantuml.jar -tsvg docs/c4/*.puml
```

### Без Java (сервер PlantUML)
Синтаксис можно проверить и отрендерить через Kroki, который принимает исходник диаграммы в теле POST-запроса:

```powershell
curl.exe -s -o diagram.svg -w "%{http_code}" -X POST -H "Content-Type: text/plain" --data-binary "@docs/c4/03-component.puml" https://kroki.io/plantuml/svg
```

Диаграммы используют встроенную библиотеку C4: `!include <C4/C4_Context>` и т.п., поэтому интернет при рендеринге не нужен. Если локальный PlantUML старый и не знает `SHOW_LEGEND()`, замените include на удалённый вариант и уберите/замените `SHOW_LEGEND()`:

```plantuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Context.puml
```

