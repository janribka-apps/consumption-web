# Consolidate AI instructions into CLAUDE.md

## Goal
One project instruction file. My generic rules now live in the global `~/.claude/CLAUDE.md`, so the repo keeps only
project-specific content, in `CLAUDE.md`.

## Scope
- Move the project content of `AGENTS.md` (project, stack, commands, default behaviour, test scope, rules table)
  into `CLAUDE.md`; drop the copied global rules and the notes about the parent `repos/CLAUDE.md`; delete `AGENTS.md`.
- Delete `.claude/agents/` (code-reviewer, component-generator, test-writer) and `ai/tasks/`; move the only
  guidance not covered by `ai/rules` (which test kind to pick) into `ai/rules/testing.md`.
- Delete `.github/copilot-instructions.md`.
- Out of scope: older specs that mention `AGENTS.md` (historical records, unchanged); `docs/`.

## Acceptance criteria
- `AGENTS.md`, `.claude/agents/`, `ai/tasks/` and `.github/copilot-instructions.md` no longer exist.
- `CLAUDE.md` holds the project, stack, commands, default behaviour, test scope and rules table, no copied global
  rules, and no reference to `repos/CLAUDE.md`, `../qa/` or `ai/tasks/`.
- Every link in `CLAUDE.md` resolves; no file outside `specs/` references `AGENTS.md`, `ai/tasks` or `.claude/agents`.

## Planned changes
- `CLAUDE.md`: replaced with the project content of `AGENTS.md`, plus the note on `.claude/rules` thin imports.
- `ai/rules/testing.md`: point to `CLAUDE.md`; add "pick the kind by the change".
- Delete `AGENTS.md`, `.claude/agents/*.md` (3), `ai/tasks/*.md` (3), `.github/copilot-instructions.md`.
