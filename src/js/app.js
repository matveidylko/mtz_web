/* Общие интеракции страницы: меню, появление секций, счётчики, бегущая строка, чат. */

import "./chat.js";
import { qrcode } from "./qr-lib.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const I18N = window.__MTZ_I18N__ || {};
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------- меню */

const burger = $("#burger");
const nav = $("#mainNav");

if (burger && nav) {
  const setOpen = (open, returnFocus = false) => {
    nav.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? I18N.menu_close || "Закрыть меню" : I18N.menu_open || "Открыть меню");
    document.body.classList.toggle("menu-open", open);
    if (open) {
      const first = nav.querySelector("a");
      first?.focus({ preventScroll: true });
    } else if (returnFocus) {
      burger.focus({ preventScroll: true });
    }
  };

  burger.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  $$("a", nav).forEach((link) => link.addEventListener("click", () => setOpen(false)));

  document.addEventListener("keydown", (event) => {
    if (!nav.classList.contains("open")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false, true);
      return;
    }
    if (event.key !== "Tab") return;
    const links = $$("a", nav);
    if (!links.length) return;
    const first = links[0];
    const last = links[links.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

/* ------------------------------------------- активная секция и появление */

const headerBar = $(".site-header");
const hero = $(".hero");

const sectionIds = ["project", "model", "locations", "technology", "testing", "video", "team", "faq", "docs"];
const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

if ("IntersectionObserver" in window) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        $$("a", nav ?? document).forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    },
    { rootMargin: "-28% 0px -62% 0px", threshold: 0 }
  );
  sections.forEach((section) => navObserver.observe(section));

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        element.classList.add("is-visible");
        /* Каскадная задержка внутри сетки: снимаем после появления, чтобы не мешала hover-анимациям */
        const delay = Number(element.dataset.revealDelay || 0);
        if (delay && !reducedMotion()) {
          element.style.transitionDelay = `${delay}ms`;
          window.setTimeout(() => {
            element.style.transitionDelay = "";
          }, delay + 720);
        }
        revealObserver.unobserve(element);
      });
    },
    { threshold: 0.01, rootMargin: "0px 0px -32px 0px" }
  );

  /* Соседние карточки в сетке появляются волной, а не разом */
  $$(".reveal").forEach((element) => {
    const parent = element.parentElement;
    const siblings = parent ? [...parent.children].filter((el) => el.classList.contains("reveal")) : [];
    if (siblings.length > 1) {
      const index = siblings.indexOf(element);
      if (index > 0 && index < 8) element.dataset.revealDelay = String(Math.min(index * 70, 420));
    }
    revealObserver.observe(element);
  });
} else {
  $$(".reveal").forEach((element) => element.classList.add("is-visible"));
}

/* --------------------------------------------------- эффекты при прокрутке */

const progressBar = document.createElement("div");
progressBar.className = "scroll-progress";
progressBar.setAttribute("aria-hidden", "true");
document.body.append(progressBar);

let scrollTicking = false;

function updateScrollEffects() {
  scrollTicking = false;
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  progressBar.style.transform = `scaleX(${progress})`;
  headerBar?.classList.toggle("is-scrolled", window.scrollY > 10);
  if (hero && !reducedMotion()) {
    /* Водяной знак «82.1» уезжает вверх медленнее контента */
    hero.style.setProperty("--wm-shift", `${Math.min(window.scrollY * 0.16, 110)}px`);
  }
}

window.addEventListener(
  "scroll",
  () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollEffects);
    }
  },
  { passive: true }
);
updateScrollEffects();

/* ---------------------------------------------------------------- счётчики */

const counters = $$(".counter");

function runCounters() {
  counters.forEach((element) => {
    const target = Number(element.dataset.target) || 0;
    if (reducedMotion()) {
      element.textContent = String(target);
      return;
    }
    const start = performance.now();
    const duration = 1100;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      element.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

const specs = $("#heroSpecs");
if (specs && "IntersectionObserver" in window) {
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        runCounters();
        counterObserver.disconnect();
      });
    },
    { threshold: 0.4 }
  );
  counterObserver.observe(specs);
} else {
  runCounters();
}

/* ------------------------------------------------------------ бегущая строка */

const marqueeTrack = $("#marqueeTrack");
if (marqueeTrack) {
  const items = [...marqueeTrack.children];
  items.forEach((item) => marqueeTrack.append(item.cloneNode(true)));
}

/* --------------------------------------------- кнопка «Изучить 3D-модель» */

$$('a[href="#viewerFrame"]').forEach((link) => {
  link.addEventListener("click", () => {
    const frame = $("#viewerFrame");
    if (!frame) return;
    window.setTimeout(() => frame.focus({ preventScroll: true }), reducedMotion() ? 0 : 450);
  });
});

/* ---------------------------------------------------------------- галерея */

const galleryItems = $$(".gallery-item");
const lightbox = $("#lightbox");

if (galleryItems.length && lightbox && typeof lightbox.showModal === "function") {
  const image = $("#lightboxImage");
  const caption = $("#lightboxCaption");
  let current = 0;
  let lastFocus = null;

  const show = (index) => {
    current = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[current];
    image.src = item.dataset.src;
    image.alt = item.querySelector("img")?.alt || "";
    caption.textContent = item.dataset.caption || "";
    /* Подгружаем соседние кадры, чтобы листание было мгновенным */
    [current - 1, current + 1].forEach((neighbour) => {
      const source = galleryItems[(neighbour + galleryItems.length) % galleryItems.length]?.dataset.src;
      if (source) new Image().src = source;
    });
  };

  const close = () => lightbox.close();

  galleryItems.forEach((item, index) => {
    item.addEventListener("click", () => {
      lastFocus = item;
      show(index);
      lightbox.showModal();
      document.body.classList.add("lightbox-open");
    });
  });

  $("#lightboxClose")?.addEventListener("click", close);
  $("#lightboxPrev")?.addEventListener("click", () => show(current - 1));
  $("#lightboxNext")?.addEventListener("click", () => show(current + 1));

  /* Клик по затемнённому фону закрывает лайтбокс */
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox || event.target.classList.contains("lightbox-inner")) close();
  });

  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(current - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      show(current + 1);
    }
  });

  /* Свайп на сенсорных экранах */
  let touchX = null;
  lightbox.addEventListener(
    "touchstart",
    (event) => {
      touchX = event.changedTouches[0]?.clientX ?? null;
    },
    { passive: true }
  );
  lightbox.addEventListener(
    "touchend",
    (event) => {
      if (touchX === null) return;
      const delta = (event.changedTouches[0]?.clientX ?? touchX) - touchX;
      if (Math.abs(delta) > 45) show(current + (delta < 0 ? 1 : -1));
      touchX = null;
    },
    { passive: true }
  );

  lightbox.addEventListener("close", () => {
    document.body.classList.remove("lightbox-open");
    image.removeAttribute("src");
    lastFocus?.focus({ preventScroll: true });
  });
}

/* ------------------------------------------------------------ видео-блок */

$$(".video-play").forEach((button) => {
  button.addEventListener("click", () => {
    const frame = button.closest(".video-frame");
    const id = frame?.dataset.videoId;
    if (!id || /^VIDEO_ID/i.test(id)) {
      const note = document.createElement("div");
      note.className = "video-placeholder is-visible";
      note.textContent = "Добавьте реальный YouTube ID";
      frame.replaceChildren(note);
      return;
    }
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    iframe.title = button.getAttribute("aria-label") || "Video";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    frame.replaceChildren(iframe);
  });
});

/* ---------------------------------------------------------------- чат */

// Чат инициализируется побочным эффектом модуля chat.js.

/* --------------------------------------------------- QR-код и адрес сайта */

const qrBox = $("#qrBox");
if (qrBox) {
  const url = location.origin + location.pathname;
  const qrUrl = $("#qrUrl");
  if (qrUrl) qrUrl.textContent = url.replace(/^https?:\/\//, "").replace(/\/$/, "") || url;
  try {
    const qr = qrcode(0, "M");
    qr.addData(url);
    qr.make();
    qrBox.innerHTML = qr.createSvgTag(5, 2);
  } catch {
    qrBox.textContent = url;
  }
}

/* --------------------------------------- офлайн-shell (service worker) */

if ("serviceWorker" in navigator) {
  const root = window.__MTZ_ROOT__ || "./";
  const activateUpdate = (worker) => {
    if (worker?.state === "installed" && navigator.serviceWorker.controller) {
      worker.postMessage({ type: "ACTIVATE_UPDATE" });
    }
  };
  navigator.serviceWorker
    .register(root + "sw.js")
    .then((registration) => {
      activateUpdate(registration.waiting);
      registration.addEventListener("updatefound", () => {
        registration.installing?.addEventListener("statechange", (event) => {
          activateUpdate(event.target);
        });
      });
    })
    .catch((error) => {
      console.warn("[MTZ SW] Registration failed; offline caching is unavailable.", error);
    });
}
