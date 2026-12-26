# Project guidance

This workspace contains the Hospital Digital Prescription Management System.
The GitHub repository is rooted in this workspace. The backend is in `backend/`
and the frontend is in the existing `frontend/` folder. Both are pushed to the
same hospital-digital-prescription-system repository.

Before planning or implementing changes, read:

1. `backend/docs/PROJECT_REQUIREMENTS.txt` for the user's complete project requirements.
2. `backend/AGENTS.md` for implementation guidance.
3. `backend/docs/BACKEND_PLAN.md` for the architecture, API design, and phased roadmap.

Use these requirements as the project reference, together with the user's latest
explicit instructions. Explain programming decisions, implementation steps, and
test results in clean, simple Pashto. Keep the code at an understandable
intermediate level.
Prefer direct field assignments, ordinary `if` statements and `for...of` loops.
Avoid unnecessary generic helpers and dense expressions. Add short, simple
Pashto comments for the main steps so the student can follow the code.

Development order: complete and test all required backend modules first, then
start frontend implementation, as requested by the user on 2026-11-02.

On 2026-12-03 the user explicitly started frontend development and requested
React with Vite, JavaScript and Tailwind CSS. This supersedes the earlier
plain-CSS-only preference. Keep CSS theme variables, the Indigo/Emerald palette,
and the restriction against DaisyUI. On 2026-12-26 the user explicitly requested
categorizing frontend and backend files into folders. This supersedes the earlier
three-folder/no-new-folder restriction. Keep frontend application code in
`frontend/src/`: `components`, `contexts`, `pages`, `api`, `utils`, `locales`,
`styles`, and `assets/fonts`. Keep browser tests in `frontend/tests/e2e`, Node
tests in `frontend/tests/unit`, and static public files in `frontend/public`.
Keep npm/Vite/Playwright config and `index.html` at the frontend root.
Browser API mocks must match server-root `/api/` requests, for example
`/^https?:\/\/[^/]+\/api\//`. Avoid the broad `**/api/**` glob, which also
intercepts Vite's `/src/api/http.js` source module.

On 2026-12-07 the user requested polished, modern interfaces for every new part,
while keeping the code understandable. Reuse the shared theme color variables
and `usePreferences()` translation function for all future frontend UI, including
validation and feedback. Support English, Pashto and Dari, persistent light/dark
preferences, and correct Pashto/Dari text rendering. Use logical start/end spacing and
keep user-entered names, medical content and API field values unchanged.

On 2026-12-08 the user requested that language changes never mirror or reorder
the navbar, sidebar, content, cards, controls or table columns. Keep the entire
interface layout LTR in all three languages; translate text without changing
element placement. Use the bundled Bahij Zar Regular/Bold fonts for Pashto.
Preserve mobile collapse behavior and do not introduce automatic RTL layouts.

On 2026-12-22 the user requested one font for Pashto and Dari and matching text
sizes across all three languages. Use the bundled Bahij Zar Regular/Bold for
both Pashto and Dari. Keep a shared CSS size scale; use the common font-face
adjustment for readability instead of language-specific root sizes or zoom.

Use the established backend directories: `models`, `controller`, `routes`,
`middleware`, `services`, `utils`, `config`, `scripts`, `tests`, and `docs`.
Keep `app.js`, `server.js`, npm files and the ignored `.env` at the backend root.
Keep the singular `controller` name. Prefer these categories over creating
more folders, and update imports, file URLs, test configuration and documentation
when moving files. See `backend/docs/PROJECT_STRUCTURE_PS.md` for the folder map.
