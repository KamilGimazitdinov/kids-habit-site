# Сайт «Утренние привычки» (morninghabits.ru)

Статический сайт из трёх страниц: обычные HTML и CSS, без фреймворков и без JavaScript,
без внешних запросов (шрифты системные, ни аналитики, ни сторонних скриптов).

| Файл | Адрес | Что это |
|---|---|---|
| `index.html` | `/` | главная (лендинг, кнопка «Начать в Telegram») |
| `oferta.html` | `/oferta` | публичная оферта |
| `privacy.html` | `/privacy` | политика конфиденциальности |
| `style.css` | — | общие стили (палитра как в Mini App: `#e8f0fe`, `#f5a623`, `#1b2436`) |
| `favicon.svg` | — | иконка |
| `serve.mjs` | — | мини-сервер для просмотра на своём компьютере |
| `check.mjs` | — | проверка: не осталось ли заглушек `[…]` |

Готовые HTML — источник правды: правьте их напрямую. Тексты документов взяты дословно
из `site-texts` (лежит рядом с этим репозиторием, в репозиторий не входит).

## Посмотреть у себя

```
node serve.mjs
```

Откройте http://localhost:8080/ (порт можно задать: `PORT=3000 node serve.mjs`).
Сервер повторяет правила Caddy, поэтому `/oferta` и `/privacy` работают без `.html`.

## Заглушки

В текстах остались заглушки в квадратных скобках: `[ФИО полностью]`, `[ИНН]`, `[email]`,
`[email для связи]`, `[дата публикации]`. Они подсвечены штриховым подчёркиванием (класс `ph`
в `style.css`; чтобы убрать подсветку, удалите правила `.ph`). Найти оставшиеся:

```
node check.mjs
```

Пока скрипт выдаёт «НЕТ» и код 1, сайт публиковать рано.

## Публикация (план, на сервере пока ничего не сделано)

1. DNS (Timeweb): A-записи `@` и `www` на IP сервера — сейчас их нет.
2. Файлы сайта положить на сервер в `~/vds-deploy/site` (только `index.html`, `oferta.html`,
   `privacy.html`, `style.css`, `favicon.svg`) и примонтировать в контейнер Caddy
   (`./site:/srv/site:ro` в `docker-compose.yml`).
3. Блок в `Caddyfile`:

```
morninghabits.ru {
    root * /srv/site
    encode zstd gzip
    try_files {path} {path}.html
    file_server
    header {
        X-Content-Type-Options nosniff
        Referrer-Policy strict-origin-when-cross-origin
    }
}

www.morninghabits.ru {
    redir https://morninghabits.ru{uri} permanent
}
```

4. Перед выкладкой — `node check.mjs` (должен выдать «Заглушек не осталось»).
5. Условия публикации документов (реквизиты, перенос БД и др.) — в служебных заметках
   вне репозитория: `site-texts/00-pered-publikaciei.md`.
