# Архитектура

## Слои

1. **Static UI** — `docs/index.html` + `docs/styles.css`; демо и pricing, SEO metadata.
2. **Client controller** — `docs/app.js`; в памяти держит выбранный сценарий, карточки, тему, навигацию и экспорт.
3. **Domain seed data** — `docs/presets.js`; демо-модели, категории, темы.
4. **Export engine** — `docs/zip-generator.js`; генерация PNG и ZIP (PKZIP Store, CRC32) на клиенте, XAML/CS/CSproj/README и HTML учебного черновика.
5. **Hosted checkout adapter** — `docs/checkout-config.js`; только публичные Gumroad product URLs. Пустые строки отключают платные CTA. Нет сервера платежей и секретов.
6. **Dev static server** — `server/dev-server.mjs`; только GET/HEAD для `docs/`, security headers, traversal check. Не production API.
7. **WPF desktop app** — `Sdi.csproj`, XAML pages, C# models/store. JSON state локально в `%LocalAppData%`; CSV export.

## Поток

```text
User edits form → client-side state → allowlist/size/type validation
  ├─ preview UI (escaped values)
  ├─ ZIP builder → download via Blob URL
  └─ report builder → escaped HTML preview via Blob URL
Checkout CTA → validate HTTPS Gumroad host + /l/ path → provider hosted checkout
```

В бесплатном генераторе данные не уходят в backend/API. Ввод ФИО/группы добавляется в загружаемый файл, если пользователь оставляет его в форме. Никакого постоянного облачного профиля не существует.

## Основные данные

В браузерной версии отдельной DB нет; `items` — массив клиентских объектов:

```text
Item { id, name, role, level, s1..s4, price, owned, color, desc }
Preset { id, title, items, categories, statLabels, currencySymbol, ... }
Theme { name, bgApp, panel, accent, card, text, ... }
```

Десктопная WPF-модель содержит `CharacterModel` и единственное JSON-хранилище сервиса `CharacterStore`; схема в `Models/CharacterModel.cs` и `Services/CharacterStore.cs`. Нет платежной, user или analytics схемы.

## API / интеграции

- **Нет собственного API.** Dev server возвращает только статические файлы.
- Checkout — редирект на официальный hosted page, публичная ссылка задаётся вручную; SDK/секрет не клиенте отсутствуют.
- Отслеживание оплат/возвратов выполняет провайдер в своём кабинете.
- Метрики, Sentry, PostHog и внешние шрифты не подключены, чтобы не добавлять внешнюю обработку данных без необходимости.

## Деплой

- Локально: Node 22+ → `npm run dev`, порт `PORT` или 4173, bind `0.0.0.0`.
- Container: `docker compose up --build`; non-root Node image, read-only filesystem and dropped Linux capabilities.
- GitHub Pages: каталог `docs/`; CI проверяет Windows WPF build + Python/Node ZIP suite, Pages публикует после успешных проверок на `main`.
- Desktop app: Windows + .NET 10 SDK; приложение использует WPF, значит Linux-песочница не может запустить GUI.

## Ограничения и масштабирование

Для цифровых пакетов статическая архитектура подходит: CDN/PaaS масштабирует чтение, нет персональных записей. Если появятся аккаунты, лицензирование, team entitlements, возврат-aware access или собственная analytics, это уже отдельный серверный продукт: auth, DB, audit log, payment webhook, idempotency, rate limiting и privacy/compliance review потребуются до запуска. Не хранить секреты в `docs/`.
