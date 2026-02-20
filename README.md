# Science Fair AI Judge

MVP web app that evaluates science and engineering fair projects using an LLM and a structured rubric.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set:
   - `DATABASE_URL` – SQLite path (default `file:./dev.db`; Prisma reads this from `prisma.config.ts`)
   - `OPENROUTER_API_KEY` – required for LLM judging
3. Run migrations: `npx prisma migrate dev`
4. Start the app: `npm run dev`

## Usage

- **Home (`/`)**: Submit a project (abstract, PDF, and project type: Science or Engineering). Submission runs evaluation synchronously and redirects to the result page.
- **Result (`/submissions/[id]`)**: View total score, overall feedback, and rubric breakdown with per-criterion scores and comments.

## API

- `POST /api/submissions` – multipart form: `abstract`, `projectType` (SCIENCE | ENGINEERING), `paper` (PDF file). Returns submission and evaluation.
- `GET /api/submissions/[id]` – returns submission and latest evaluation.

## Stack

- Next.js 16 (App Router), TypeScript, Tailwind
- Prisma 7 + SQLite (`@prisma/adapter-better-sqlite3`)
- OpenAI API for rubric-based evaluation
- PDF text extraction via `unpdf`
- PDFs stored under `uploads/` (configurable with `UPLOAD_DIR`)
