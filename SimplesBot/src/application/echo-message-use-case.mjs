// Use case эха: отвечает на обычный текст с задержкой, чтобы не спамить.
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

export const echoMessageUseCase = {
  // Задержка ответа в миллисекундах (5 секунд).
  replyDelayMs: 5000,

  async execute({ chatId, text }) {
    // Отправляем в фоне: вебхук не должен ждать эти 5 секунд.
    setTimeout(
      () =>
        telegramApiClient
          .sendMessage(chatId, `я повторяю за тобой: ${text}`)
          // Ловим ошибку сети, чтобы не было unhandled rejection.
          .catch((error) => console.error("echo reply failed:", error.message)),
      this.replyDelayMs,
    );
  },
};

