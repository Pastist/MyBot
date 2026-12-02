export const pendingCommands = {
  ttlMs: 10 * 60 * 1000,
  byChat: new Map(),

  set(chatId, command) {
    this.removeExpired();
    this.byChat.set(chatId, {
      command,
      expiresAt: Date.now() + this.ttlMs,
    });
  },

  take(chatId) {
    const pending = this.byChat.get(chatId);
    this.byChat.delete(chatId);

    if (!pending || pending.expiresAt <= Date.now()) {
      return null;
    }

    return pending.command;
  },

  clear(chatId) {
    this.byChat.delete(chatId);
  },

  removeExpired() {
    const now = Date.now();

    for (const [chatId, pending] of this.byChat) {
      if (pending.expiresAt <= now) {
        this.byChat.delete(chatId);
      }
    }
  },
};
