// Корневое Hono-приложение: подключает роутер и отдаёт JSON-404 для прочих путей.
import { Hono } from "hono";
import { telegramWebhookRouter } from "./telegram-webhook-router.mjs";

export const HttpApp = new Hono();

// Все Telegram-запросы идут через /telegram (вебхук — /telegram/webhook).
HttpApp.route("/telegram", telegramWebhookRouter);
HttpApp.notFound((c) => c.json({ message: "Not Found ☕️", code: "404" }, 404));

