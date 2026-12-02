// Use case отправки: обёртка, чтобы presentation не зависел от адаптера напрямую.
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

export const sendMessageUseCase = {
  async execute({ chatId, text }) {
    return telegramApiClient.sendMessage(chatId, text);
  },
};

