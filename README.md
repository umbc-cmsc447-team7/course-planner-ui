# Course Prerequisite Planner — Team 7

A web application for browsing Johns Hopkins University (JHU) courses, viewing prerequisites, and planning academic schedules.

**Live site:** https://course-planner-tau.vercel.app

Built with **React, JavaScript, and Vite**. Course data, prerequisite graphs, student records and login come from Team B’s deployed API ([course-prereq-team3](https://course-prereq-team3.fastapicloud.dev/docs)). This app does not run its own backend.

## Prerequisites

- [Node.js](https://nodejs.org/) (v20.19+ or v22.12+)
- Git
- VS Code (recommended)

## Installation & Setup

**1. Clone the repository**

```bash
git clone https://github.com/umbc-cmsc447-team7/course-planner-ui.git
cd course-planner-ui
```

**2. Set up and start the frontend**

```bash
npm install
cp .env.example .env
npm run dev
```

Open the localhost URL displayed in your terminal (usually `http://localhost:5173`). Leave `VITE_API_URL` empty. The browser calls Team B's paths (`/courses`, `/prereq-graph`, `/users`, `/historys`, `/auth`, `/terms` and `/plans`) on this app, and Vite forwards them to Team B. Their API does not send CORS headers, so do not point `VITE_API_URL` at their host.

Deploy the frontend only. `vercel.json` rewrites the same paths to Team B, then falls back to `index.html` for the app routes. Do not set `VITE_API_URL` in the Vercel project.

## Login and roles

Sign in with one of Team A's demo accounts (student, counselor or admin). Login goes through Team B's `POST /auth/login`, which checks the password with Supabase Auth. Ask Team A for the demo account passwords; do not write them in this repo. The app keeps only who is signed in (until the tab closes); the token Team B returns is not used, because their other endpoints don't check it.

Each role sees only its own screens, following Team A's permission matrix (`src/auth/permissions.js`).

Plans are stored by Team B's `/plans`. A plan is one term of courses. "Generate & save" sends `{ student_id, term_id, course_ids }` to Team B's plan generator, which checks prerequisites and offerings and may swap a course the student can't take yet for one of its prerequisites; the planner lists any swaps. Saved plans lists the student's plans as "Plan 1", "Plan 2", … (Team B's plans have no name). Edit actions for admins and counselors show as "Coming soon" until Team B adds write endpoints.

## Other Commands

```bash
npm run build    # Build for production
npm run lint     # Check code quality
```

## Team Collaboration

Before starting work:

```bash
git checkout main
git pull origin main
git checkout -b feature/your-feature-name
```

After making changes:

```bash
git add .
git commit -m "Describe your changes"
git push -u origin feature/your-feature-name
```

Create a **Pull Request** on GitHub for review before merging into `main`.

## Notes

- Run `npm install` after pulling changes that update dependencies.
- Never commit passwords, Supabase secret keys, or `.env` files containing credentials.
- Coordinate API and database integration with Teams A and B.
