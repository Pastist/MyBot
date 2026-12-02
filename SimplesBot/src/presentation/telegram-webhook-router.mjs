import { Hono } from "hono";
import { WEBHOOK_SECRET } from "../../../token.mjs";
import { sendMessageUseCase } from "../application/send-message-use-case.mjs";
import { echoMessageUseCase } from "../application/echo-message-use-case.mjs";
import { pendingCommands } from "./pending-commands.mjs";
import { handleStart } from "./handlers/start-handler.mjs";
import { handleWeather } from "./handlers/weather-handler.mjs";
import { handleConvert } from "./handlers/convert-handler.mjs";

export const telegramWebhookRouter = new Hono();

const FALLBACK_REPLY = "Что-то пошло не так. Попробуйте ещё раз или отправьте /start.";
const NON_TEXT_REPLY = "Я понимаю только текстовые команды 🙂";
const UNKNOWN_COMMAND_REPLY = "Не знаю такую команду. Отправьте /start, чтобы увидеть список команд.";

const commands = {
  "/start": () => handleStart(),
  "/weather": (args) => handleWeather(args),
  "/convert": (args) => handleConvert(args),
};

const commandsWithInput = new Set(["/weather", "/convert"]);

function parseCommand(text) {
  const [raw = "", ...args] = text.trim().split(/\s+/);

  return {
    command: raw.replace(/@.+$/, "").toLowerCase(),
    args,
    isCommand: raw.startsWith("/"),
  };
}

telegramWebhookRouter.post("/webhook", async (c) => {
  if (c.req.header("X-Telegram-Bot-Api-Secret-Token") !== WEBHOOK_SECRET) {
    return c.json({ message: "Unauthorized" }, 401);
  }

  let update;
  try {
    update = await c.req.json();
  } catch {
    return c.json({ message: "Bad Request" }, 400);
  }

  const message = update?.message;
  const chatId = message?.chat?.id;

  if (!chatId) {
    return c.json({});
  }

  try {
    if (!message.text) {
      await sendMessageUseCase.execute({ chatId, text: NON_TEXT_REPLY });
      return c.json({});
    }

    const { command, args, isCommand } = parseCommand(message.text);

    if (isCommand) {
      pendingCommands.clear(chatId);

      const handler = commands[command];

      if (!handler) {
        await sendMessageUseCase.execute({ chatId, text: UNKNOWN_COMMAND_REPLY });
        return c.json({});
      }

      if (args.length === 0 && commandsWithInput.has(command)) {
        pendingCommands.set(chatId, command);
        await sendMessageUseCase.execute({ chatId, text: await handler(args) });
        return c.json({});
      }

      await sendMessageUseCase.execute({ chatId, text: await handler(args) });
      return c.json({});
    }

    const pendingCommand = pendingCommands.take(chatId);

    if (pendingCommand) {
      const reply = await commands[pendingCommand](message.text.trim().split(/\s+/));
      await sendMessageUseCase.execute({ chatId, text: reply });
      return c.json({});
    }

    await echoMessageUseCase.execute({ chatId, text: message.text });
  } catch (error) {
    console.error("webhook handling failed:", error);
    await sendMessageUseCase.execute({ chatId, text: FALLBACK_REPLY }).catch((sendError) => {
      console.error("fallback reply failed:", sendError.message);
    });
  }

  return c.json({});
});
