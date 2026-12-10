# Интерактивная VR-модель МТЗ 82.1 — сайт проекта

Статический сайт-визитка проекта учащихся Национального детского технопарка
(Минск, 2026): интерактивная VR-модель трактора МТЗ 82.1 на Oculus Quest 2.

- **12 локаций** — от музея и сборочного цеха до вспашки, уборки снега и покоса
- **4 агрегата** — плуг, отвал, прицеп, роторная косилка
- **Физика** — Д-243 (81 л.с.), КПП Low/High, геометрия Аккермана, прицеп на ConfigurableJoint
- **ИИ-ассистент** — локальная база → OpenRouter → офлайн-fallback
- **13 найденных и исправленных дефектов**, целевой порог 72 FPS

## Что на сайте

| Раздел | Содержимое |
|---|---|
| Hero + 3D-вьюер | интерактивная GLB-модель: агрегаты, ракурсы, окраска, автоповорот, разнесение узлов, фон, PNG-скриншот с плашкой, полный экран |
| Галерея | 8 реальных скриншотов приложения + лайтбокс (←/→, Esc, свайп) |
| Материалы | PDF-презентация и буклет (прямые ссылки) |
| Контакты | благодарности, авторы и QR-код на текущий адрес сайта |
| Чат | демо-ассистент по фактам проекта; облачный режим со стримингом включается после деплоя Worker |
| RU / EN | `/` — русская версия, `/en/` — английская, переключатель в шапке |
| Офлайн | service worker кэширует страницы, стили, скрипты и шрифты |

## Запуск локально

Нужен только Python 3.10+ (без зависимостей):

```bash
python tools/build.py          # сборка src/ + assets/ → dist/
python -m http.server 8123 -d dist   # http://localhost:8123
```

Дополнительно (по желанию):

```bash
python tools/prepare_media.py            # перегенерация галереи/OG/иконок (Pillow)
python tools/make_placeholder_models.py  # перегенерация временных GLB-заглушек
python tools/fetch_fonts.py              # перекачать локальные шрифты (нужен интернет)
```

## Структура

```
src/
  templates/   base.html, sections.html, footer.html
  content/     ru.json, en.json, chat-facts.json (факты и локальные ответы чата)
  css/         site.css (базовый), extra.css (добавки), fonts.css (генерируется)
  js/          app.js, viewer.js (three.js), chat.js, config.js, qr-lib.js
  sw.js        service worker (собирается в dist/sw.js)
assets/        img/gallery, img/og-*.jpg, docs/*.pdf, docs/screenshots.zip, fonts/*.woff2
assets-src/    источники: screenshots/ (98 PNG → витрина + архив), docx/, photos/, models-upload/ (не публикуется)
models/        5 GLB (сейчас заглушки, помечены бейджем «ДЕМО-МОДЕЛЬ»)
dist/          готовый сайт (deploy-артефакт, в git не коммитится)
tools/         build.py, prepare_media.py, make_placeholder_models.py, fetch_fonts.py, inspect_glb.py, fix_glb_outliers.py
docs/          ai-setup.md, MAINTENANCE.md
.github/       workflows/deploy.yml — сборка и публикация на GitHub Pages
```

## Публикация

Выходная папка — `dist/`. Деплой автоматический: GitHub Actions
(`.github/workflows/deploy.yml`) собирает `python tools/build.py` на каждый пуш
в `main` и публикует `dist/` на GitHub Pages:
<https://matveidylko.github.io/mtz_web/>

Все пути в сборке относительные к корню сайта, поэтому та же папка
пригодна и для Cloudflare Pages (там работает `_headers` с кэш-политикой).

Чат через OpenRouter — по инструкции `docs/ai-setup.md`; без Worker чат отвечает
из локальной базы.

## Стек

Three.js r160 (CDN, GLB + Draco), vanilla JS (ES-модули), Python stdlib для
сборки, Pillow для медиа. Без Node/npm — сборка запускается где угодно.

## Авторы

Дылько Матвей, Петлицкий Кирилл — учащиеся Национального детского технопарка.
Руководители: Ильясова М. С., Прудник А. М., Коркин Л. Р.
