# HallPass Pro — STA (Student → Teacher → Admin)

The classic 3-role hall pass workflow:
1. **Student** requests a hall pass from the teacher they're with (blocked automatically if on an active admin hold or if they already have an open pass).
2. **Teacher** approves, denies, or confirms return, for their own requests or for any student they look up (sees live timers, overdue alerts, and admin hold warnings).
3. **Admin** sees every pass across the school, views analytics/insights, **overrides** teacher decisions (approve/deny/recall/force-return) with a reason, manages staff, students and destinations, places/lifts **student holds** with reasons & optional expiration, and tracks every action in an audit log.

## Choosing the Right Version (STA vs. TA vs. STDA)

**This repo is `STA` (Student → Teacher → Admin).** Pick one version for your school — each runs standalone with its own database:

| Repo | Workflow | Student Logins? | Best When Your School Wants... |
| --- | --- | --- | --- |
| **[HallPassPro-TA](https://github.com/27coder/HallPassPro-TA)** | Teacher → Admin | No (roster only) | Minimal friction, younger students (e.g. under 13 / COPPA), or teachers controlling pass creation directly without student accounts. |
| **[HallPassPro-STA](https://github.com/27coder/HallPassPro-STA)** *(this repo)* | Student → Teacher → Admin | Yes | Students requesting their own passes with teacher approval/denial, without needing staff stationed at every destination. |
| **[HallPassPro-STDA](https://github.com/27coder/HallPassPro-STDA)** | Student → Teacher → Destination → Admin | Yes | Two-point accountability (transit out, desk check-in, send back, return) and live destination capacity limits where desks (nurse, library, office) are staffed. |

## Self-Hosting, Ownership & Maintenance Policy

This is an unpaid, community/student-maintained open-source project released under the [MIT License](LICENSE) and provided **"as is"** with no warranty.

- **Self-hosted & school-owned data:** Your school hosts its own instance and database and owns all student data. The authors do not host, access, or receive any data from your deployment.
- **No ongoing support or security patching:** The authors do not actively monitor CVEs or commit to patching, triaging security reports, or meeting response deadlines. Any school deploying this app is responsible for reviewing the code, keeping dependencies updated, and securing its own deployment (see [SECURITY.md](SECURITY.md)).

## Setup

Requires **Node.js `>=22 <25`** (CI runs Node `24`) and PostgreSQL.

1. `npm ci`
2. Copy `.env.example` to `.env` (**not** `.env.local` — the CLI scripts load `.env`) and set `DATABASE_URL` and `NEXTAUTH_SECRET`. Use a database that only this app uses.
   For Cloud SQL, the database in a Firebase project, follow [`docs/deploy.md`](docs/deploy.md) instead.
3. `npx prisma migrate deploy`. If the database was set up with `db push` before, start with an empty one.
4. Then one of:
   - **Demo, fake data only:** set `DEMO_MODE`, `ALLOW_DEMO_SEED` and `DEMO_SEED_TARGET` (`user@host[:port]/database` from your `DATABASE_URL`, or `user@project:region:instance/database` for Cloud SQL), then `npm run seed`.
   - **Real use:** leave those unset and run `node scripts/create-admin.js`. That admin adds everyone else in the app.
5. `npm run dev` (runs on http://localhost:3001)

## Logins

- Staff passwords need 15 or more characters. The password from `create-admin.js` must be changed at the first login.
- After 5 wrong passwords in a row, that login has to wait: 1 minute, then 2, 4, 8, up to an hour. After 30, an admin unlocks it
  under Staff or Students. If the only admin is locked: `node scripts/unlock-login.js someone@school.org`.
- Give each app its own `NEXTAUTH_SECRET`.

## Passes left open

A pass still open from an earlier day stops counting as out, and the student can get a new one. It's shown as "not confirmed", because nobody
confirmed the return. Set `SCHOOL_TIME_ZONE` so the day starts at the right time. The demo passes are from the day you ran the seed.

## Where things are

- `lib/pass-rules.ts`: who may do what with a pass, and when. The API and the screens both use it.
- `lib/passes.ts`: how this app stores passes. `lib/students.ts`: the same for students.
- `lib/app-config.ts`: the words and roles that differ between the three apps.
- `components/`: the shared parts of the screens.
- Guides for the people who use it are in [`docs/guides`](docs/guides).

## Checks

`npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build`. GitHub Actions runs them on pull requests and pushes to `main`.

## Demo Accounts

These exist only after seeding. The login page lists them only when `DEMO_MODE` is `true`.

- **Admin:** `admin@example.com` / `admin123`
- **Teacher (Ms. Rivera, Rm 101):** `teacher@example.com` / `teacher123`
- **Teacher (Mr. Chen, Rm 204):** `teacher2@example.com` / `teacher123`
- **Student (Alex Morgan):** `student@example.com` / `student123`
- **Student on Hold (Jordan Lee):** `jordan@example.com` / `student123`

## License, Security & Privacy

- [License (MIT)](LICENSE)
- [What is stored, and who sees it](docs/privacy.md)
- [Security & maintenance policy](SECURITY.md)
- [Putting this app online](docs/deploy.md)
