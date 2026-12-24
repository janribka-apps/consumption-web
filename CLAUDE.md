# CLAUDE.md — Consumptions Web

Project instructions for AI tools. My global rules are in `~/.claude/CLAUDE.md`; the "Test scope of this repo"
section below takes precedence over the global test rules.

## Project

Web app for tracking consumption. pnpm + Turborepo monorepo in `src/`: the app is `src/apps/web`
(React 19, TypeScript, Vite, React Compiler), shared packages in `src/packages/*`.

Stack: Tailwind 4 + HeroUI, TanStack Router / Query / Form, Zustand, Zod, i18next (`public/locales/{cs,en}`),
Vitest + Testing Library, Playwright (e2e). Architecture: Feature-Sliced Design. Node 24 ([src/.nvmrc](src/.nvmrc)).

### Commands (run in `src/`)

- `pnpm lint` (zero warnings), `pnpm check-types`, `pnpm build`
- `pnpm test` unit + component tests (Vitest, all workspaces); `pnpm test:ci` the same for CI (non-watch);
  `pnpm test:e2e` Playwright e2e tests (first run: `pnpm --filter web exec playwright install chromium`; config in
  [src/apps/web/playwright.config.ts](src/apps/web/playwright.config.ts), helpers in
  [src/apps/web/e2e/support/mockApi.ts](src/apps/web/e2e/support/mockApi.ts)).
  One file: `pnpm --filter web exec vitest run <path>`.
- `pnpm --filter web dev` starts the dev server (port 3002)
- `pnpm format` runs Prettier

### Default behavior

- Reuse the layout of the reference page [src/apps/web/src/pages/Home.tsx](src/apps/web/src/pages/Home.tsx); do not invent new patterns.
- When unsure, read existing code (e.g. `features/auth`) and follow the established patterns.
- Do not duplicate existing logic. Prefer the simpler solution.

## Branches, PRs and labels

- Branch from `main` as `<type>/<short-name>`, with a type prefix: `feat/`, `fix/`, `chore/`, `docs/`, `refactor/`,
  `test/`, `ci/`, `perf/`, `build/`.
- PR title in Conventional Commits: `<type>(<optional scope>): <summary>`, type one of `feat`, `fix`, `docs`, `test`,
  `ci`, `refactor`, `perf`, `chore`, `revert`, `build`; `!` before `:` marks a breaking change. PRs are squash-merged,
  so the title becomes the commit on `main`.
- Issue title: a plain sentence that describes the problem or task, without a type or area prefix (the labels carry
  them).
- Every PR and issue gets one `typ:` and one `oblast:` label; set them when you create it
  (`gh pr create --label ...`, `gh issue create --label ...`):
  - `typ:` from the type: `feat`, `perf` → `typ:funkce`; `fix`, `revert` → `typ:chyba`; `refactor`, `chore` →
    `typ:uklid`; `docs`, `test`, `ci`, `build` → `typ:ukol`; `typ:diskuze` only for discussion issues.
  - `oblast:`: `oblast:web`, or `oblast:admin` for the admin interface.
- [.github/workflows/pr-checks.yml](.github/workflows/pr-checks.yml) checks the title, sets the `typ:` label that
  matches it (and `oblast:web` if no `oblast:` label is set) and fails if a label is missing.

## Test scope of this repo (takes precedence over the global test rules)

- Unit and component tests: co-located in a `__tests__/` folder next to the code, `*.test.ts(x)`,
  Vitest + Testing Library, run by `pnpm test`. No snapshots.
- E2E tests: `src/apps/web/e2e/`, `*.spec.ts`, Playwright (Chromium), API mocked via route interception,
  run by `pnpm test:e2e`.
- There is no QA tester: E2E tests and the PR description cover UI flows.

## Coding rules

Rules live in the files listed below. Read the "always" files before any code change; read the others when you touch
matching files.
`.claude/rules/*.md` are thin files that import these `ai/rules/*.md` and load automatically by path (`paths:`
frontmatter). Edit the rule text in `ai/rules/`, never in `.claude/rules/`.

| Rule file                                                | Read                                                          | Covers                                     |
| -------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------ |
| [ai/rules/architecture.md](ai/rules/architecture.md)     | always                                                        | FSD layers, segments, where code goes      |
| [ai/rules/simplicity.md](ai/rules/simplicity.md)         | always                                                        | simple vs complex, abstraction, priority   |
| [ai/rules/react.md](ai/rules/react.md)                   | `src/apps/web/src/**/*.{ts,tsx}`                              | components, TypeScript, memoization, state |
| [ai/rules/naming-imports.md](ai/rules/naming-imports.md) | `src/apps/web/src/**/*.{ts,tsx}`                              | naming, `@web/*` alias, import groups      |
| [ai/rules/data-fetching.md](ai/rules/data-fetching.md)   | `features/`, `entities/`, `shared/api/` in `src/apps/web/src` | api layers, Query, Zustand, Zod            |
| [ai/rules/tailwind.md](ai/rules/tailwind.md)             | `src/**/*.{tsx,css}`                                          | Tailwind, HeroUI                           |
| [ai/rules/visual-pattern.md](ai/rules/visual-pattern.md) | `pages/`, `widgets/`, `shared/ui/` in `src/apps/web/src`      | page layout, copy `Home.tsx`               |
| [ai/rules/routing.md](ai/rules/routing.md)               | `app/routes/`, `app/router/`, `pages/` in `src/apps/web/src`  | TanStack Router file routes                |
| [ai/rules/forms.md](ai/rules/forms.md)                   | `use*Form.ts`, `*Form*.tsx`, `src/packages/schemas/`          | TanStack Form + Zod                        |
| [ai/rules/testing.md](ai/rules/testing.md)               | `*.test.ts(x)`, `__tests__/`, `src/apps/web/e2e/`             | unit, component and e2e test conventions   |

If rules conflict: [ai/rules/simplicity.md](ai/rules/simplicity.md) priority order decides logic and structure,
[ai/rules/visual-pattern.md](ai/rules/visual-pattern.md) decides layout.
Full reference docs (not auto-loaded, partly outdated): [docs/ui-coding-rules.md](docs/ui-coding-rules.md),
[docs/tailwind-styling-rules.md](docs/tailwind-styling-rules.md), [docs/forms-guide.md](docs/forms-guide.md),
[docs/visual-pattern.md](docs/visual-pattern.md), [docs/code-review-checklist.md](docs/code-review-checklist.md).
