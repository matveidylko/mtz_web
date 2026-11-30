/* Чат: локальная база знаний + опциональный прокси OpenRouter. */

import { CHAT_FACTS } from "./chat-facts.js";
import { AI, DEV } from "./config.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* Язык страницы: RU — корень, EN — /en/. Факты и подписи берём из словаря. */
const LANG = (document.documentElement.lang || "ru").toLowerCase().startsWith("en") ? "en" : "ru";
const FACTS = CHAT_FACTS[LANG] || CHAT_FACTS.ru;
const T = (window.__MTZ_I18N__ && window.__MTZ_I18N__.chat) || {};

const log = $("#chatMessages");
const form = $("#chatForm");
const input = $("#chatInput");
const typing = $("#typingIndicator");
const stateLabel = $("#chatState");
const settings = $("#chatSettings");

const RULES =
  T.rules ||
  "You are the assistant of the project website. Answer briefly and only about this project. Facts (JSON): ";

const SYSTEM_PROMPT =
  RULES +
  // Для LLM достаточно фактов: локальные ответы (answers) нужны только офлайн-базе
  // и только увеличивают тело запроса — Worker отклоняет всё, что больше 18 000 байт.
  JSON.stringify(FACTS.facts);

const normalize = (text) =>
  String(text)
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[ъь]/g, "")
    .replace(/[^a-zа-я0-9×]+/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

function findAnswer(question) {
  const words = normalize(question);
  if (!words.length) return null;
  let best = null;
  let bestScore = 0;
  FACTS.answers.forEach((entry) => {
    let score = 0;
    const keys = entry.keywords.flatMap(normalize);
    words.forEach((word) => {
      keys.forEach((key) => {
        if (word === key) score += 3;
        else if (word.length > 3 && key.length > 3 && (word.startsWith(key) || key.startsWith(word))) score += 2;
      });
    });
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  });
  return bestScore >= 2 ? best.answer : null;
}

const history = [];
let busy = false;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function setState(label) {
  if (stateLabel) stateLabel.textContent = label;
}

function setBusy(value) {
  busy = value;
  if (typing) typing.classList.toggle("show", value);
  if (log) log.setAttribute("aria-busy", String(value));
  const submit = form?.querySelector("button");
  if (submit) submit.disabled = value;
  if (input) input.disabled = value;
}

function addBubble(text, who) {
  if (!log) return;
  const bubble = document.createElement("div");
  bubble.className = `bubble ${who === "user" ? "user" : ""}`;
  const label = document.createElement("small");
  label.textContent = who === "user" ? T.you || "Вы" : T.assistant || "Ассистент";
  bubble.append(label, document.createTextNode(String(text)));
  log.append(bubble);
  log.scrollTop = log.scrollHeight;
}

function endpoint() {
  return AI.proxyUrl.trim();
}

async function requestRemote() {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 45000);
  try {
    const messages = [{ role: "system", content: SYSTEM_PROMPT }, ...history.slice(-6)];
    const response = await fetch(endpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({ messages }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 413) throw new Error(T.err_413 || "the request is too large");
      if (response.status === 429) throw new Error(T.err_429 || "too many requests");
      throw new Error(data?.error?.message || data?.message || `HTTP ${response.status}`);
    }
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer === "string" && answer.trim()) return answer.trim();
    if (Array.isArray(answer)) {
      const joined = answer.map((part) => (typeof part === "string" ? part : part?.text || "")).join("").trim();
      if (joined) return joined;
    }
    throw new Error(T.err_empty || "the model returned an empty answer");
  } finally {
    window.clearTimeout(timeout);
  }
}

const FALLBACK =
  T.fallback ||
  "I could not find an exact answer in the local knowledge base. Ask about locations, physics, the trailer, equipment, testing or the team.";

async function ask(question) {
  const clean = String(question || "").trim();
  if (!clean || busy) return;

  addBubble(clean, "user");
  if (input) input.value = "";
  setBusy(true);
  history.push({ role: "user", content: clean });

  try {
    let answer;
    if (endpoint()) {
      setState(T.remote || "● OPENROUTER");
      try {
        answer = await requestRemote();
        setState(T.connected || "● AI CONNECTED");
      } catch (error) {
        const local = findAnswer(clean);
        setState(T.fallback_state || "● LOCAL FALLBACK");
        answer = local
          ? (T.ai_fallback || "The AI is unavailable ({error}). Answer from the local knowledge base:\n\n{answer}")
              .replace("{error}", error.message)
              .replace("{answer}", local)
          : (T.ai_error || "Could not reach the AI: {error}. Check your connection or rephrase the question.").replace(
              "{error}",
              error.message
            );
      }
    } else {
      answer = findAnswer(clean) || FALLBACK;
      if (!reducedMotion()) await new Promise((resolve) => window.setTimeout(resolve, 320));
    }
    addBubble(answer, "assistant");
    history.push({ role: "assistant", content: answer });
    if (history.length > 8) history.splice(0, history.length - 8);
  } finally {
    setBusy(false);
    input?.focus({ preventScroll: true });
  }
}

if (form && log) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input?.value);
  });

  $("#chatSuggestions")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-prompt]");
    if (button) ask(button.dataset.prompt);
  });

  $("#chatClear")?.addEventListener("click", () => {
    if (busy) return;
    history.length = 0;
    log.replaceChildren();
    addBubble(T.cleared || "Chat cleared. Ask a new question about the project.", "assistant");
  });

  if (DEV && settings) {
    settings.hidden = false;
    const proxyInput = $("#chatProxyUrl");
    const modelInput = $("#chatModel");
    if (proxyInput) proxyInput.value = AI.proxyUrl;
    if (modelInput) modelInput.value = AI.model;

    $("#chatAiSave")?.addEventListener("click", () => {
      AI.proxyUrl = proxyInput?.value.trim() || "";
      AI.model = modelInput?.value.trim() || "openrouter/free";
      const status = $("#chatSettingsStatus");
      if (!AI.proxyUrl) {
        setState(T.local || "● LOCAL BASE");
        if (status) status.textContent = T.saved_empty || "No proxy URL — the local knowledge base is in use.";
        return;
      }
      setState(T.proxy_set || "● PROXY CONFIGURED");
      if (status) status.textContent = T.saved || "Proxy set. Requests will go through your Worker.";
    });

    $("#chatAiDisable")?.addEventListener("click", () => {
      AI.proxyUrl = "";
      if (proxyInput) proxyInput.value = "";
      setState(T.local || "● LOCAL BASE");
      const status = $("#chatSettingsStatus");
      if (status) status.textContent = T.disabled || "AI disabled. The chat answers from the local knowledge base.";
    });
  }

  // Диагностика бюджета промпта: Worker отклоняет тела больше 18 000 байт.
  if (DEV) {
    const bytes = new TextEncoder().encode(SYSTEM_PROMPT).length;
    console.info(`[chat] lang=${LANG} system prompt: ${bytes} bytes`);
  }
}

export { ask, findAnswer };
