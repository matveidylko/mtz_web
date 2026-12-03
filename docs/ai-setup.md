# Настройка ИИ-чата через Cloudflare Worker

Чат сайта работает в три контура: локальная база знаний → облачная модель через
OpenRouter (этот Worker) → офлайн-fallback. Без Worker чат тоже работает —
просто отвечает только локальная база. Worker нужен, чтобы модель отвечала
свободным текстом и при этом ключ OpenRouter **никогда не попадал в браузер**.

## 1. Получить ключ OpenRouter

1. Зарегистрироваться на <https://openrouter.ai>.
2. Keys → Create Key → скопировать ключ (`sk-or-...`).

## 2. Создать Worker

Вариант А — через панель (без инструментов):

1. <https://dash.cloudflare.com> → Workers & Pages → Create → Worker.
2. Имя, например `mtz-chat-proxy` → Deploy.
3. Edit code → вставить содержимое `openrouter-worker.js` из корня проекта → Deploy.

Вариант Б — через wrangler:

```bash
wrangler deploy openrouter-worker.js --name mtz-chat-proxy --compatibility-date 2024-09-01
```

## 3. Задать переменные

Worker → Settings → Variables and Secrets:

| Переменная | Значение | Обязательно |
|---|---|---|
| `OPENROUTER_API_KEY` | ключ из шага 1 (лучше как Secret) | да |
| `ALLOWED_ORIGIN` | адрес сайта, например `https://matveidylko.github.io` | да |
| `OPENROUTER_MODEL` | модель, по умолчанию `openrouter/free` | нет |
| `RATE_LIMIT` | запросов/мин с одного IP, по умолчанию `20` | нет |

## 4. Подключить сайт

В `src/js/config.js` вписать адрес Worker:

```js
export const AI = { proxyUrl: "https://mtz-chat-proxy.<account>.workers.dev", ... };
```

и пересобрать сайт (`python tools/build.py`). Проверить: в чате статус меняется
на «● ПРОКСИ НАСТРОЕН» (в dev-режиме) / «● ИИ ПОДКЛЮЧЁН» после первого ответа.

## 5. Что уже сделано в Worker

- CORS строго на `ALLOWED_ORIGIN`;
- валидация тела: только `{ messages }`, 1–14 сообщений, роли system/user/assistant;
- лимит тела 18 000 байт (413), лимит частоты 429;
- модель фиксируется на сервере — клиент не может выбрать платную;
- **стриминг**: при `{ messages, stream: true }` Worker проксирует SSE-поток
  OpenRouter и отдаёт `Content-Type: text/event-stream`; при ошибке апстрима
  возвращается обычный JSON, клиент это понимает;
- `temperature 0.35`, `max_tokens 520` — короткие ответы по теме проекта.

После обновления `openrouter-worker.js` вставьте новый код в Worker и нажмите
Deploy. Старый Worker без стриминга тоже совместим: `chat.js` читает обычный
JSON-ответ и просто показывает его целиком.

## Ограничения

- Rate limit считается в памяти конкретного изолята Worker — это «мягкий»
  лимит, но вместе с бесплатной квотой OpenRouter его достаточно.
- Никогда не публикуйте ключ в `config.js`, HTML или репозитории.
