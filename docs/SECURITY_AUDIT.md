# Security review (repository desk audit)

**Дата:** 2026-12-08. **Scope:** static browser generator, generated report/ZIP, local static preview server, CI config. Это не penetration test, не OWASP ZAP scan, не Snyk scan и не независимая аудит-аттестация.

## Проверено / закрыто в этом изменении

- **HTML injection/XSS:** пользовательские поля проходят `escapeHtml` на динамических карточках и `escapeXml` в отчёте; C# string literal exporter экранирует slash/quotes/control chars. Regression test проверяет hostile `<img>` text.
- **Namespace / path injection:** project name allowlisted по `^[A-Za-z_][A-Za-z0-9_]{0,63}$`; framework и preset allowlisted; не более 100 записей; numeric bounds, длины строк и HEX цвет валидируются до экспорта.
- **ZIP path:** экспортируемое имя — валидированный identifier; archive создаётся in-memory, entries фиксированы.
- **Checkout redirect:** только HTTPS `gumroad.com` / subdomain и путь `/l/`; публичные ссылки пусты; все CTA disabled по умолчанию. Private API credentials не принимаются в frontend config.
- **Dev server:** bind `0.0.0.0`; только GET/HEAD; URI decode error handled; root containment check; 403 за traversal; CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`; запросы/поля не логируются.
- **Container config:** non-root Node user, read-only root filesystem, dropped capabilities, `no-new-privileges`, tmpfs for `/tmp`; Docker image/compose not run in this sandbox.
- **Browser headers:** meta CSP с `default-src 'self'`, ограниченными скриптами, источниками картинок/соединений, `object-src 'none'`, `base-uri 'none'`. Inline styles оставлены для текущего UI, поэтому `style-src 'unsafe-inline'` является известным ослаблением.
- **Data minimization:** нет аккаунтов/API/analytics/cookies; экспорт генерируется локально. Показать пользователю, что введённые поля попадают в файл.
- **Dependencies:** веб-приложение без npm runtime dependencies; therefore no npm package tree to audit. Python packer использует стандартную библиотеку.
- **Tests:** `npm test` проверяет экспорт для пяти сценариев, ZIP CRC, XML, escaped report, валидаторы. Dev server вручную проверен на 200 и traversal 403.

## Не проверено / не заявляется

- WPF GUI и компиляция экспортированного ZIP в реальной Windows/Visual Studio среде этой Linux-песочницей не выполнялись. CI workflow настроен, но его успешный удалённый результат в этом запуске не проверен.
- OWASP ZAP, Snyk, SonarQube/CodeQL, Lighthouse, Playwright, Sentry, Dependabot, CSRF backend endpoints, password hashing, DB encryption, backup/restore не подключены: приложение не имеет API, логина, DB или серверной сессии.
- GitHub Pages нельзя произвольно оснастить X-Frame-Options/CSP HTTP response headers этим репозиторием. Meta CSP помогает, но не заменяет headers; если необходимо полноценное anti-clickjacking/headers, используйте host/CDN с конфигурацией response headers.
- Реальный checkout/выплата/налоги/refunds и hosted file delivery не проверены. Коммерческая ссылка не настроена.
- Content Security Policy на dev сервере не равна проверенной CSP на production Pages.

## Перед live-платежами / публикацией

- [ ] Провести реальный тест checkout → покупка → автоматическая доставка правильного ZIP → refund/dispute flow.
- [ ] Включить защищённый checkout у провайдера, проверить условия, налоги, политику возврата и локальную доступность выплат.
- [ ] Выполнить Windows build и запустить каждый экспортированный target в clean VM; добавить Playwright или browser smoke test на настоящем браузере.
- [ ] Провести Lighthouse на deployed URL; проверить пять размеров viewport (320, 768, 1024, 1440, 1920) и клавиатурный сценарий.
- [ ] Сверить policy/terms/privacy с действительным доменом, Merchant of Record и юрисдикцией продавца.
- [ ] Закрепить GitHub Actions по full commit SHA, включить Dependabot/CodeQL, если проект станет частью продаваемой инфраструктуры.
