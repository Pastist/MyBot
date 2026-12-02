// Состояние «команда ждёт аргумент»: хранится в памяти процесса, отдельно по чатам.
export const pendingCommands = {
  // Сколько ждём ответ пользователя: 10 минут.
  ttlMs: 10 * 60 * 1000,
  // chatId → { command, expiresAt }.
  byChat: new Map(),

  // Запоминаем команду и время, когда ожидание истечёт.
  set(chatId, command) {
    this.removeExpired();
    this.byChat.set(chatId, {
      command,
      expiresAt: Date.now() + this.ttlMs,
    });
  },

  // Забираем ожидание один раз: после ответа оно больше не нужно.
  take(chatId) {
    const pending = this.byChat.get(chatId);
    this.byChat.delete(chatId);

    if (!pending || pending.expiresAt <= Date.now()) {
      return null;
    }

    return pending.command;
  },

  // Сбрасываем ожидание, например когда пришла новая команда.
  clear(chatId) {
    this.byChat.delete(chatId);
  },

  // Чистим просроченные записи, чтобы Map не разрастался.
  removeExpired() {
    const now = Date.now();

    for (const [chatId, pending] of this.byChat) {
      if (pending.expiresAt <= now) {
        this.byChat.delete(chatId);
      }
    }
  },
};

