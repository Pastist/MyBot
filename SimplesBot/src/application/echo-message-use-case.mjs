import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

export const echoMessageUseCase = {
  replyDelayMs: 5000,

  async execute({ chatId, text }) {
    setTimeout(
      () =>
        telegramApiClient
          .sendMessage(chatId, `я повторяю за тобой: ${text}`)
          .catch((error) => console.error("echo reply failed:", error.message)),
      this.replyDelayMs,
    );
  },
};
