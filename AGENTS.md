# Project guidance

This workspace contains the Hospital Digital Prescription Management System.
The application and its GitHub repository are in `backend/`.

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

Do not create new folders. Use the existing project directories for new files,
including `backend/models`, `backend/controller`, `backend/routes`,
`backend/middleware`, and `backend/docs`.
