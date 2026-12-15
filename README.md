# Hall Pass Pro — Teacher, Student & Admin

An open-source school hall pass management system with three user roles: **Student**, **Teacher**, and **Admin**.

## Workflow

1. **Students** create hall pass requests specifying departure room, destination, and reason/notes.
2. **Teachers** approve or deny pending requests from their students and confirm student returns.
3. **Admins** have school-wide visibility to monitor all hall passes across all students and teachers.
4. **Timer** tracks elapsed duration on approved passes.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and configure `DATABASE_URL`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL`.
3. Push the Prisma schema: `npx prisma db push`
4. (Optional) Seed demo accounts: `npm run seed`
5. Build and start: `npm run build && npm run start` (or `npm run dev` for development)

## Demo Accounts

Auto-provisioning of demo accounts on login is disabled by default for production safety. To enable demo login in a test environment, set `ENABLE_DEMO_ACCOUNTS="true"` (and optionally `NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS="true"` to show credentials on the login page) or run `npm run seed`:

- **Admin:** `admin@example.com` / `admin123`
- **Teacher:** `teacher@example.com` / `teacher123`
- **Student:** `student@example.com` / `student123`

## License

Licensed under the [MIT License](LICENSE).
