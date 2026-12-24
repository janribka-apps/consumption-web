# Testing

Two kinds of tests, kept apart. No snapshot tests. Scope and commands: `CLAUDE.md`.
Pick the kind by the change: logic and component behaviour → unit or component test; user flows across pages →
e2e test.

## Unit and component tests (Vitest + Testing Library)

Environment: jsdom, no globals — import `describe`, `it`, `expect`, `vi` from `vitest`.

- Scope: logic (stores, API modules, hooks, validators, mappers) and components (render and the key interaction).
- Tests live in a `__tests__/` folder next to the code under test; file name `<Subject>.test.ts(x)`.
- Mock collaborators with `vi.mock` / `vi.hoisted`; the real store is fine when it is the unit under test.
  Mock `react-i18next` as `useTranslation: () => ({ t: (key) => key })`.
- Components: `render` / `screen` from `@testing-library/react`; call `cleanup()` and `vi.clearAllMocks()` in
  `afterEach`. Prefer `user-event` for interaction.
- Test names are in English camelCase: `test<Subject><Behavior>`, e.g. `testRefreshSessionFailureCallsLogout`.
- One case per test; use `it.each` when several inputs share one assertion.
- Cover the happy path and the main error path of logic; component tests cover render and the key interaction.
- The `@web` alias is configured in `vitest.config.ts`.

## E2E tests (Playwright)

- Files `*.spec.ts` in `src/apps/web/e2e/`; Chromium only. Config: `src/apps/web/playwright.config.ts`
  (starts Vite in mode `e2e` on plain HTTP, port 3003); type-checked by `tsconfig.e2e.json`.
- First run on a machine: `pnpm --filter web exec playwright install chromium`.
- Import `test`, `expect`, `mockApi` and `csrfHeaders` from `e2e/support/mockApi.ts`, not from `@playwright/test`.
  Its `test` blocks every `/api/` request by default; mock what a test needs with `mockApi(page, method, path, ...)`.
- The API is always mocked via route interception; no real backend, no real network. Never match routes with a glob like
  `**/api/**`: it also catches Vite modules such as `/src/shared/api/*.ts` and the app renders blank.
- Mocks that must authenticate (login, refresh) send `csrfHeaders`; the app captures the CSRF token from response headers.
- Avoid mocking a 403: the axios interceptor treats it as an expired session and calls refresh.
- Seed a session with `page.addInitScript` writing `sessionStorage["auth-storage"]` and mock `GET web/auth/refreshToken`.
- One user flow per test; tests are independent and set up their own mocks.
- Locate elements by role or label, not by CSS class.
