# Visual pattern (page layout)

Source of truth: the real implementation in `src/apps/web/src/pages/Home.tsx` (sections in
`src/apps/web/src/widgets/home/`). Copying the reference beats interpreting rules. Consistency over creativity.
Exception: where the New pattern section below allows something else, that section wins.

## Procedure

1. Find the most similar section in the reference page.
2. Copy its structure exactly (section, container, grid, cards, decoration).
3. Replace content only (text, data).
4. If nothing identical exists, reuse the closest section and adapt content only. Do not create a new layout.

## Rules

- A page is a sequence of full-width sections. No custom page-level layout wrappers.
- One layout pattern per section; never mix or nest layout systems.
- Do not change spacing, grid, radius or structure; do not "improve" or refactor copied layouts.
- Reuse the reference structures for hero, feature cards, pricing cards and CTA sections.
- Background decoration behaves as in the reference (absolute, non-interactive).
- Copy hover states, transitions and accessibility patterns exactly; add no new interaction patterns.
- Conflicts: reference page > new pattern; existing structure > modified layout; content-only change >
  structural rewrite; readability > visual effects.

## New pattern

- When the task (the issue or my instruction) explicitly asks for a new design system, a new look, a new pattern or a
  full redesign, the rules above don't apply to what it replaces.
- Otherwise the existing look stays (colors, typography, spacing, radius, hover states):
  - a redesign of one part may change the structure of that part only
  - a new component is fine when no existing one fits; the page layout stays
- When it isn't clear which case applies, ask me. If you think a new pattern is needed but the task doesn't ask for
  it, say so and why, but don't build it.
- Build a new pattern only after I approve its mockup or design document. The task itself is not that approval.
- The PR that first builds it also updates this file (the reference page, the structures to reuse, the rules that
  changed) and the other rule files and docs that name the old reference page (e.g. `CLAUDE.md`), but not `specs/`.
- From then on it is the existing pattern. Parts of the approved design that aren't built yet follow its mockup or
  design document, and pages with the old look keep it until their part is built.
