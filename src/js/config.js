/* Настройки клиента. Меняются при деплое; секретов здесь быть не должно. */

export const AI = {
  // URL Cloudflare Worker-прокси. Пусто — чат работает только на локальной базе.
  proxyUrl: "",
  // Настройки ниже доступны только в режиме ?dev=1.
  model: "openrouter/free",
};

export const DEV = new URLSearchParams(window.location.search).has("dev");
