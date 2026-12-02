# Architecture guidelines

These guidelines apply to SimplesBot and its future development. It is intentionally a small three-layer architecture, not Clean Architecture.

## Layers

- `presentation/` — Hono app (`telegram-http-app.mjs`), webhook router (`telegram-webhook-router.mjs`), command handlers (`handlers/*-handler.mjs`) and pending-input state (`pending-commands.mjs`).
- `application/` — use cases: `echo-message-use-case.mjs`, `weather-use-case.mjs`, `convert-use-case.mjs`, `send-message-use-case.mjs`.
- `adapters/` — external HTTP: `telegram-api-client.mjs`, `weather-api-client.mjs`, `cbr-api-client.mjs`.

`index.mjs` is only the entry point: it starts the HTTP server and registers the webhook and the bot command menu.

Dependencies are concrete and direct: `presentation → application → adapters`. Do not introduce dependency inversion, interfaces, dependency injection, or separate entity objects.

## Implementation rules

- Use object literals for architectural objects; do not use classes.
- Keep one object per file and export it by name.
- File names are kebab-case (`telegram-webhook-router.mjs`); object names are camelCase (`telegramWebhookRouter`).
- Put behavior in the layer responsible for it: Telegram and external transport in adapters, scenarios and validation in use cases, parsing and user-facing texts in presentation.
- Adapters never form user-facing text: they return data or an `Error` with a `code`.
- Keep the `.mjs` module format and use explicit relative imports.
- Keep reply delays in the object that owns them: `echoMessageUseCase`.
