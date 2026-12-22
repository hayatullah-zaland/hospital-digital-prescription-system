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
and the restriction against DaisyUI. On 2026-12-05 the user requested exactly
three frontend source folders: `components`, `contexts`, and `pages`. Keep all
frontend files in these folders or the frontend root. Do not add other source
folders or nested folders.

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

Do not create further folders. Use the existing project directories for new files,
including `backend/models`, `backend/controller`, `backend/routes`,
`backend/middleware`, and `backend/docs`.
