# Engineering tools and skills log

**Date:** 2026-12-08. This is an existing vanilla JS/C# repository; tooling was chosen to fit it rather than importing a React/Next design system unrelated to the app.

## Installed / configured

| Tool | Status | Purpose / source |
|---|---|---|
| ESLint + `@eslint/js` + `globals` (dev dependencies) | Installed via npm; `eslint.config.mjs`; `npm run lint` passes | Lint browser JS and Node dev server; [ESLint](https://github.com/eslint/eslint), [globals](https://github.com/sindresorhus/globals) |
| Prettier (dev dependency) | Installed; targeted new config/server/package files formatted; `npm run format:check` passes | Consistent formatting on newly added infrastructure; [Prettier](https://github.com/prettier/prettier) |
| Node built-in `node:assert` + Python verification approach | Existing Python + Node VM regression harness retained and extended; no additional test runner needed | ZIP CRC, generated XAML XML, escaping and validation tests; [Node.js](https://github.com/nodejs/node) |
| GitHub Pages actions | Workflow configured for CI and Pages deploy from `main`; deploy gated on successful tests | [actions/configure-pages](https://github.com/actions/configure-pages), [actions/upload-pages-artifact](https://github.com/actions/upload-pages-artifact), [actions/deploy-pages](https://github.com/actions/deploy-pages) |
| Dependabot | `.github/dependabot.yml` configured for npm and GitHub Actions weekly updates | [Dependabot](https://github.com/dependabot) |
| Local static server security headers | Implemented in `server/dev-server.mjs`, no runtime package | Read-only GET/HEAD, CSP and common response headers |

The npm audit at installation time reported **0 vulnerabilities** for the installed development dependency tree. This is a point-in-time result, not a security certification. `package-lock.json` is committed to make `npm ci` reproducible.

## Reviewed but intentionally not installed

- **shadcn/ui, Tailwind, Radix, Aceternity:** current experience is a static browser editor, not React. Replacing its design stack would add complexity without improving the existing interaction; responsive CSS and shared variables remain in `docs/styles.css`.
- **Next.js / TypeScript / Prisma / PostgreSQL / Auth:** no server-rendered app, cloud user data, login, or DB requirement was validated. Static Pages is faster and has smaller attack surface for downloadable digital learning material.
- **Vitest/Jest/Playwright/Cypress:** tests exercise the actual generator in Node VM and verify ZIPs via Python. No browser binary is available in this Linux sandbox; adding Playwright without executing browser tests would be misleading. Add when a browser runner is provisioned.
- **OWASP ZAP / Snyk / SonarQube / CodeQL:** not run, so no scan is claimed. These tools need a provisioned CI scope and meaningful server/compiled target. Security limitations are documented in `docs/SECURITY_AUDIT.md`.
- **Husky/lint-staged:** local pre-commit hooks are not required for safe CI; lint is enforced in Actions instead.
- **Lighthouse CI, image optimization, Sentry, PostHog:** no production domain, image-heavy app, or analytics consent model. A Lighthouse run needs deployed public URL and actual browser.
- **Figma-to-code, external UI kits:** not imported; no license or integration need established.

## Reproducible commands

```bash
npm ci
npm run lint
npm run format:check
npm test
npm run pack:learning
```
