# Repository Guidelines

## Project Structure & Module Organization
This repository is a small Next.js App Router project for publishing Markdown content from a tree of notes. Main routes and API handlers live in `app/`, including public pages in `app/page.tsx` and `app/n/[...slug]/page.tsx`, plus admin and auth endpoints under `app/admin/` and `app/api/`. Reusable UI lives in `components/`, while shared server utilities such as auth, Prisma access, Markdown rendering, and content helpers live in `lib/`. Database schema and the local SQLite file are in `prisma/`. Static assets belong in `public/`.

## Build, Test, and Development Commands
Use `npm run dev` to start the local dev server at `http://localhost:3000`. Use `npm run build` to create a production build, and `npm run start` to serve that build. Use `npm run lint` to run ESLint with Next.js core-web-vitals rules. For database work, run `npm run db:push` to sync the Prisma schema to SQLite and `npm run prisma:generate` to regenerate the Prisma client after schema changes.

## Coding Style & Naming Conventions
The codebase uses TypeScript, React 19, and Next.js 16. Follow the existing style: double quotes, semicolons, and 2-space indentation in Prisma files and 2-space-equivalent formatting in TypeScript via the existing formatter. Name React components in PascalCase, utility modules in lowercase (for example `lib/auth.ts`), and route files using Next.js conventions such as `page.tsx` and `route.ts`. Keep server helpers in `lib/` and avoid placing shared logic directly inside route handlers.

## Testing Guidelines
No automated test suite is checked in yet. Until one is added, treat `npm run lint` and `npm run build` as the minimum verification for every change. When adding tests, place them next to the feature or in a top-level `tests/` directory, and use descriptive names such as `markdown-view.test.ts`.

## Commit & Pull Request Guidelines
This repository currently has no git commit history, so no project-specific commit convention exists yet. Use short, imperative commit subjects like `Add admin node reorder route`. Pull requests should describe the user-facing change, note any schema or env updates, and include screenshots for UI changes in `app/` or `components/`.

## Configuration Tips
Copy `.env.example` to `.env` before first run. Required variables are `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `DATABASE_URL`. Do not commit local database contents or populated secrets.
