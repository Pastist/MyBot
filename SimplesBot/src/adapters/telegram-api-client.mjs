// Адаптер Telegram Bot API: только HTTP-запросы, без текстов для пользователя.
import { TELEGRAM_TOKEN, WEBHOOK_SECRET } from "../../../token.mjs";

export const telegramApiClient = {
  // Токен подставляется в базовый URL; сам токен хранится в token.mjs вне git.
  baseUrl: `https://api.telegram.org/bot${TELEGRAM_TOKEN}`,


  // Long polling: получает обновления (в текущей схеме используется webhook).
  async getUpdates(offset) {
    const response = await fetch(`${this.baseUrl}/getUpdates?offset=${offset}`);
    const data = await response.json();
    return data.result;
  },

  // Отправляет текст в чат; при ошибке HTTP выбрасываем исключение наверх.
  async sendMessage(chatId, text, options = {}) {
    const payload = { chat_id: chatId, text };

    // reply_markup нужен, например, для force_reply или клавиатур.
    if (options.replyMarkup) {
      payload.reply_markup = options.replyMarkup;
    }

    const response = await fetch(`${this.baseUrl}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`sendMessage failed: ${response.status} ${body}`);
    }
  },  

  // Регистрирует список команд для кнопки «Меню» и автодополнения.
  async setMyCommands(commands) {
    const response = await fetch(`${this.baseUrl}/setMyCommands`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commands }),
      signal: AbortSignal.timeout(10000),
    });

    return response.json();
  },

  // Привязывает бота к публичному URL туннеля и задаёт секрет вебхука.
  async setWebhook(url) {
    const response = await fetch(`${this.baseUrl}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, secret_token: WEBHOOK_SECRET }),
    });
    return response.json();
  },
};