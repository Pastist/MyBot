// Точка входа: запускает HTTP-сервер, регистрирует webhook и меню команд бота.
import { serve } from "@hono/node-server";
import { HttpApp } from "./src/presentation/telegram-http-app.mjs";
import { telegramApiClient } from "./src/adapters/telegram-api-client.mjs";

// Порт локального сервера, на который смотрит CloudPub-туннель.
const PORT = Number(process.env.PORT ?? 3002);

// Команды для кнопки «Меню» и автодополнения в клиенте Telegram.
const BOT_COMMANDS = [
  { command: "start", description: "Приветствие и список команд" },
  { command: "weather", description: "Текущая погода в городе" },
  { command: "convert", description: "Перевод суммы в USD" },
];

serve({ fetch: HttpApp.fetch, port: PORT }, async (info) => {
  console.log(`Server is running on http://localhost:${info.port}`);

  // Публичный HTTPS-адрес туннеля, который проксирует запросы на localhost:3002.
  const webhookUrl = "https://cheerily-convincing-tattler.cloudpub.ru:443" + "/telegram/webhook";
  const result = await telegramApiClient.setWebhook(webhookUrl);
  console.log("setWebhook:", result);

  // Меню команд не критично для работы бота: ошибку регистрации только логируем.
  try {
    const commandsResult = await telegramApiClient.setMyCommands(BOT_COMMANDS);
    console.log("setMyCommands:", commandsResult);
  } catch (error) {
    console.error("setMyCommands failed:", error.message);
  }
});

