# Security & Maintenance Policy

## Maintenance status (read first)

This is an unpaid, community/student-maintained open-source project released under the [MIT License](LICENSE). It is provided **"as is"**, with no warranty and no ongoing support or patching commitment.

- The authors do **not** actively monitor CVEs, run a security triage program, or guarantee fixes or response timelines.
- Any school or organization that adopts this software **self-hosts its own copy and owns its own data**. Your IT team is responsible for reviewing the code, keeping dependencies updated, configuring backups and access controls, and securing your deployment.
- Automated dependency pull requests are configured via `.github/dependabot.yml` as a best-effort convenience, and forks can enable GitHub's built-in Dependabot alerts and PRs on their own copy.

## Reporting issues

There is no private vulnerability disclosure program or guaranteed response timeline. If you spot a bug or security concern:

- Open a **public issue on GitHub** without including any real student data, credentials, secrets, or live exploit details targeting a deployed school instance.
- If your school runs this in production, **handle urgent fixes directly in your own fork** (or take the deployment offline and fall back to paper passes until your IT team resolves it).

## How the apps protect data

- **Every request is checked on the server.** The role comes from the database each time, so a changed role or a deactivated person counts from the next request.
- **Passwords** are stored as bcrypt hashes. Staff need 15 or more characters, students 8, and common ones are refused. New people get a one-time password that they must change.
- **Wrong passwords** make a login wait, longer each time. After 30 in a row, an admin unlocks it. The answer is the same for an email that doesn't exist.
- **Logins** end after 12 hours, and at once after a password change. A login for this app never works in the other HallPass Pro apps (STA, TA or STDA).
- **Requests from other websites** are refused, and a content security policy blocks scripts that aren't ours.
- **Rules for passes** are in one file, `lib/pass-rules.ts`, and tested for every role, action and status. The database itself allows only one open pass per student.
- **The audit log** is written together with every change. If one fails, neither is saved.
- **Input** is checked on the server for type and length, and shown as plain text.
- **No default accounts.** The demo accounts exist only after someone runs the seed, and it refuses a database with real users.

## For whoever runs it

- Give each app its own database and its own `NEXTAUTH_SECRET`, and never commit `.env`.
- Never set `DEMO_MODE` or run the seed on a real site.
- Make the first admin with `node scripts/create-admin.js`. Have at least two admins.
- Turn on two-step login for GitHub, the hosting and the database.
- Turn on backups for the database, and try to restore one.
- Let as few people as possible connect to the database, and take the right away when they leave the team.
- When someone leaves the school, deactivate them.
- Review and update packages regularly (for example, by enabling Dependabot alerts in your fork).

## Known limits

- There is no two-step login and no login with Google or Microsoft yet.
- An admin can see and change everything, so give that role to few people. What they do through the app is in the audit log.
- Anyone with direct access to the database can change it, the audit log too.
