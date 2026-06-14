# Workflows

Use this file for repeatable procedures. Use `AGENTS.md` for routing and
always-loaded rules.

## Start Work

1. Read `AGENTS.md`.
2. Use its routing table to load the smallest useful docs.
3. Check repository status before editing.
4. Preserve unrelated edits.

## Close Work

1. Run relevant validation.
2. Update docs whose authority changed.
3. Record durable decisions in `docs/decisions.md`.
4. Move exploratory notes into `docs/ideas.md` or leave them in
   `docs/workbench/` with clear status.

## Requirement Promotion

Use this workflow when user interviews or exploratory notes become durable
project direction.

1. Capture the interview or background report in `docs/workbench/`.
2. Promote durable product direction to `docs/vision.md`.
3. Promote shared terminology to `docs/ontology.md`.
4. Promote system shape and boundaries to `docs/architecture.md`.
5. Promote committed implementation order to `docs/plan.md` and short-lived
   next steps to `docs/todo.md`.
6. Record irreversible or important decisions in `docs/decisions.md`.
7. Leave uncommitted possibilities in `docs/ideas.md`.

## Planning References

- Keep roadmap and release status in `docs/plan.md`.
- Keep short-lived implementation queue and validation gaps in `docs/todo.md`.
- Do not duplicate current roadmap status in this workflow file.

## App Validation

- Run `npm run test -- --run` before closing implementation work.
- Run `npm run build` before closing implementation work.
- For manual UI checks, start the local dev server with
  `npm run dev -- --host 127.0.0.1`.
- Run browser visual checks when a browser instance is available.
- If no browser instance is available, record the gap in `docs/todo.md` or
  session closeout notes instead of treating it as a blocker.

## Feature Design Checks

Before adding an editor feature, check:

- Does it support the direct pixel-editing, PNG modification, color-reduction,
  or tile-inspection workflows in `docs/vision.md`?
- Does it need command-history integration?
- Does it affect project-file serialization?
- Does it need to work on the active layer, a selection, a group, the layer
  stack below an adjustment layer, or a clipped target?
- Does it need preview state distinct from committed state?
