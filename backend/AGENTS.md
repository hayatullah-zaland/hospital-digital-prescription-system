# Hospital Digital Prescription Management System

The repository root is now the workspace above this backend folder; frontend/
is its sibling. Run backend npm commands here and frontend npm commands there.
Both applications share the existing GitHub repository and its preserved history.

## Requirements reference

Read `docs/PROJECT_REQUIREMENTS.txt` before planning or implementing features.
It preserves the complete requirements provided by the user on 2026-11-02.
Follow the requirements together with the user's latest explicit instructions.
Describe gaps between existing code and the requirements; existing behavior is
not proof that a requirement has been completed.
Use `docs/BACKEND_PLAN.md` for the backend architecture and phased implementation
order. Keep its descriptions of existing and planned functionality accurate.

## Working style

- On 2026-12-26 the user requested categorizing all files. This supersedes the
  earlier restriction on new folders. Use `models`, `controller`, `routes`,
  `middleware`, `services`, `utils`, `config`, `scripts`, `tests`, and `docs`.
  Keep HTTP handlers in the singular `controller` directory, shared workflow
  logic in `services`, small reusable calculations in `utils`, host setup in
  `config`, operator tools in `scripts`, and automated checks in `tests`.
  Keep `app.js`, `server.js`, npm files and ignored environment files at the
  backend root. See `docs/PROJECT_STRUCTURE_PS.md`; update paths when moving files.
- Complete and test all required backend modules before starting frontend
  implementation, as requested on 2026-11-02. Cover the backend APIs for every
  required module, including the patient portal, dashboards, notifications,
  reports, and settings. Frontend planning can inform API design, but React
  implementation comes after the backend phases.
- Explain decisions, implementation steps, and completed work in clean, simple Pashto.
- Keep code understandable at an intermediate level, reusable, and maintainable.
- Prefer direct field assignments, ordinary `if` statements and `for...of` loops.
  Avoid unnecessary generic helpers, dynamic object copying, and dense chains
  of callbacks. Add short Pashto comments that explain the main steps. Keep
  input validation in a clear, small function or middleware within existing
  directories, and explain the request flow when separating it from a controller.
- Develop in manageable phases. Before application code, explain the relevant
  architecture, database relationships, folder structure, API endpoints, role
  permissions, and place in the development roadmap. Establish the complete
  project design before expanding into additional modules.
- Preserve existing work and test the functionality after each phase. Report
  what was completed, what was tested, and any remaining limitations accurately.
- Use focused tests for the changed module, adding affected modules when needed.
  Run the full suite for changes with broad effects, such as shared authentication
  or middleware, and at major milestones. Documentation/comment-only changes
  normally need no application tests. Keep output to summaries and failures;
  do not rerun successful tests without a new change or unresolved concern.
- Reuse relevant existing code before adding new logic. Avoid duplicate code and
  unnecessary rewrites. Use a small, clearly named function when it removes real
  repetition; keep code short and capable while preserving easy intermediate-level
  readability. Avoid clever expressions or abstractions added only to shorten code.
- After completing and testing each requested feature or code change, automatically
  create a detailed Git commit and push it to the configured GitHub branch. The
  user granted standing authorization on 2026-11-22; do not ask again for each part.
  Use a clear commit title and a body explaining what changed, why, test results,
  and relevant remaining limitations. Stage only files belonging to the task;
  preserve unrelated local edits and exclude secrets. Verify the push and report
  the commit ID. If the push is blocked, report the reason without claiming success
  or forcing an overwrite of remote work.
- Use `validator` for backend input validation, as requested in this conversation.
  The specified frontend form stack is React Hook Form with Zod.

## Stack and interface

- Follow the MERN stack and the specific libraries listed in the requirements.
- Use React with Vite, JavaScript, Tailwind CSS and CSS theme variables, as
  explicitly requested on 2026-12-03. This replaces the earlier plain-CSS-only
  preference. Do not use DaisyUI.
- Build responsive, accessible interfaces with light/dark modes and persistent themes.
- Use Indigo `#4f46e5` as the primary color and Emerald `#10b981` as the secondary color.

## Primary objectives

Prioritize all five objectives: structured digital prescriptions, drug-interaction
detection, patient medical/prescription history, signed prescription transmission
to authorized pharmacies, and medication allergy/sensitivity alerts. Track partial
features as partial; basic prescription CRUD alone does not fulfill all five.

## Authorization and clinical data

- Enforce permissions on the server by role and relationship to the patient or
  pharmacy. Keep personal medical information protected.
- Use password hashing, secure authentication/session handling, audit trails,
  traceable approval, and protection against unauthorized prescription changes.
- Signed prescriptions must not be silently modified or deleted. Corrections
  and cancellations must remain traceable.
- Drug-interaction and allergy checking require a reliable, validated medication
  knowledge source. Academic synthetic data must be explicitly labeled simulated
  and unsuitable for actual patient care. Do not present a demonstration rule
  set as validated clinical checking.
- Use safe, fictional test data for development and demonstrations.
