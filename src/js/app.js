/* Общие интеракции страницы: меню, появление секций, счётчики, бегущая строка, чат. */

import "./chat.js";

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
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.01, rootMargin: "0px 0px -32px 0px" }
  );
  $$(".reveal").forEach((element) => revealObserver.observe(element));
} else {
  $$(".reveal").forEach((element) => element.classList.add("is-visible"));
}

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

/* ---------------------------------------------------------------- чат */

// Чат инициализируется побочным эффектом модуля chat.js.
