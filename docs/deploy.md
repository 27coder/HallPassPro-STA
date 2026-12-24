# Putting an app online (Firebase)

For the **owner** of the Firebase project, the person who pays and has all rights. The app and its database are both in that project:

- **Firebase App Hosting** runs the app. Not the older "Firebase Hosting".
- **Cloud SQL for PostgreSQL** is the database. It's the same product that Firebase SQL Connect uses, in the same project and on the same bill.

This repository is the standalone **STA** app. All examples below use `hallpass-sta`, `hallpass_sta`, `STA_DATABASE_URL` and `STA_NEXTAUTH_SECRET`.

**Not Firestore.** The apps need PostgreSQL. Don't run `firebase init dataconnect` or `firebase deploy --only dataconnect` for these databases: it can change or drop tables.

## Before you start

- A Firebase project on the pay-as-you-go plan (Blaze), with a budget alert.
- **What it costs:** the smallest database (`db-f1-micro`) is about 10 US dollars a month in Virginia, and App Hosting comes on top. Look at Google's price page for
  today's prices. The database costs money all the time, also when nobody uses the app.
- **Before real students:** the school agrees in writing, or owns the project itself. See [privacy.md](privacy.md).

All commands are for **Cloud Shell**, a terminal in the browser with everything installed. Open https://shell.cloud.google.com and log in as the owner. When it asks
to authorize, say yes. Replace `PROJECT` with the ID of the Firebase project:

```bash
gcloud config set project PROJECT
```

```bash
git clone https://github.com/27coder/HallPassPro-STA.git && cd HallPassPro-STA && npm ci
```

Is Cloud Shell closed and opened again? Then do `gcloud config set project PROJECT` and `cd HallPassPro-STA` again.

## The first time

**1. Log in to Firebase.** It shows a link and asks for the code from it.

```bash
npx -y firebase-tools@latest login --no-localhost
```

**2. Make the backend.** Choose region `us-east4`, the name `hallpass-sta`, the root directory `/`, this repository and the branch `main`. When it asks to deploy now,
say **no**. It shows the address of the app. Keep that for step 7.

```bash
npx -y firebase-tools@latest apphosting:backends:create --project PROJECT
```

**3. Make the database server.** Once for all apps. It takes about 10 minutes.

```bash
gcloud services enable sqladmin.googleapis.com secretmanager.googleapis.com
```

```bash
gcloud sql instances create hallpass \
  --database-version=POSTGRES_17 --edition=enterprise --tier=db-f1-micro --region=us-east4 \
  --storage-type=SSD --storage-size=10 --storage-auto-increase \
  --assign-ip --connector-enforcement=REQUIRED --ssl-mode=ENCRYPTED_ONLY \
  --backup --backup-start-time=07:00 --retained-backups-count=14 --enable-point-in-time-recovery \
  --deletion-protection
```

Nobody can connect to it directly. Only accounts that you allow get in, through Google's own connector.

**4. Let the app use it.**

```bash
gcloud projects add-iam-policy-binding PROJECT --role=roles/cloudsql.client --condition=None \
  --member=serviceAccount:firebase-app-hosting-compute@PROJECT.iam.gserviceaccount.com
```

**5. Make the database of this app.** Every app has its own database, user and password. The password is made here and goes straight into Google's safe place for
secrets, so nobody has to see or copy it. Run the four commands in the same window:

```bash
gcloud sql databases create hallpass_sta --instance=hallpass
```

```bash
DB_PASSWORD=$(openssl rand -hex 24)
```

```bash
gcloud sql users create hallpass_sta --instance=hallpass --password="$DB_PASSWORD"
```

```bash
printf 'postgresql://hallpass_sta:%s@localhost/hallpass_sta' "$DB_PASSWORD" |
  gcloud secrets create STA_DATABASE_URL --replication-policy=automatic --data-file=-
```

The host is really `localhost`. The app finds the server with the connection name in step 7.

**6. Make the secret that signs the logins,** and let the app read both. Don't let it change `apphosting.yaml`, the names are already there.

```bash
openssl rand -base64 32 | tr -d '\n' | gcloud secrets create STA_NEXTAUTH_SECRET --replication-policy=automatic --data-file=-
```

```bash
npx -y firebase-tools@latest apphosting:secrets:grantaccess STA_DATABASE_URL,STA_NEXTAUTH_SECRET --backend hallpass-sta --project PROJECT
```

**7. Settings in the Firebase console**, under App Hosting, `hallpass-sta`, Settings:

- **Environment:** add `INSTANCE_CONNECTION_NAME`. This command shows the value, which looks like `project:us-east4:hallpass`:

  ```bash
  gcloud sql instances describe hallpass --format='value(connectionName)'
  ```

- **Environment:** add `NEXTAUTH_URL`, the full address of the app with `https://` and no `/` at the end. Logins don't work without it.
- **Deployment:** turn automatic rollouts **off**. Otherwise every merge into `main` goes online at once, before its database is ready.
- Only for a demo with made-up data: add `DEMO_MODE` with the value `true`. Never do this on a site with real people.

If the school isn't on US Eastern time, change `SCHOOL_TIME_ZONE` in `apphosting.yaml`.

**8. Set up the tables.** First tell this window which database to use:

```bash
export INSTANCE_CONNECTION_NAME=$(gcloud sql instances describe hallpass --format='value(connectionName)')
```

```bash
export DATABASE_URL=$(gcloud secrets versions access latest --secret=STA_DATABASE_URL)
```

```bash
node scripts/prisma.js migrate deploy
```

It shows the database and asks before it does anything. Check that it's the right one.

Then **one** of these:

- **Real use:** make the first admin.

  ```bash
  node scripts/create-admin.js
  ```

- **A demo, with made-up data only.** Never use this database for real people later.

  ```bash
  DEMO_MODE=true ALLOW_DEMO_SEED=true DEMO_SEED_TARGET="hallpass_sta@$INSTANCE_CONNECTION_NAME/hallpass_sta" npm run seed
  ```

**9. Put it online.**

```bash
npx -y firebase-tools@latest apphosting:rollouts:create hallpass-sta --git-branch main --project PROJECT
```

**10. Check it.** Log in, open every tab, make and close a pass, and log out.

## Every update after that

1. Merge into `main`. In Cloud Shell, get the new code with `git pull` and `npm ci`.
2. Do step 8 again, without the admin or the demo data. It does nothing when there is no change to the database.
3. Do step 9 again.

Something wrong? The Firebase console can go back to an earlier rollout. That doesn't change the database back.

## Letting someone else update the database

The owner allows that person's Google account, here `person@example.com`, to connect and to read this one secret:

```bash
gcloud projects add-iam-policy-binding PROJECT --role=roles/cloudsql.client --condition=None --member=user:person@example.com
```

```bash
gcloud secrets add-iam-policy-binding STA_DATABASE_URL --role=roles/secretmanager.secretAccessor --member=user:person@example.com
```

They can use Cloud Shell and step 8. In step 8 they type the connection name themselves, because they can't look it up:
`export INSTANCE_CONNECTION_NAME=PROJECT:us-east4:hallpass`. To take it away again, run the two commands with `remove-iam-policy-binding`.

On their own Windows computer it also works. Install Google's `gcloud`, then in PowerShell, in the `HallPassPro-STA` folder:

```powershell
gcloud auth application-default login
```

```powershell
$env:INSTANCE_CONNECTION_NAME = "PROJECT:us-east4:hallpass"
```

```powershell
$env:DATABASE_URL = gcloud secrets versions access latest --secret=STA_DATABASE_URL --project=PROJECT
```

```powershell
node scripts/prisma.js migrate deploy
```

`gcloud` keeps the login on that computer. On a shared one, use Cloud Shell, or log out at the end with `gcloud auth application-default revoke` and `gcloud auth revoke`.

## The size of the database

Every size allows a fixed number of connections, for all apps on it together. Some of them are for Google itself. Every app opens up to
`maxInstances` x 4, which is 8 now. During a rollout, that app opens up to twice as many, because the old and the new version run at the same time:

| Size | Connections | Good for |
| --- | --- | --- |
| `db-f1-micro` | 25 | A demo, or a first try with one app |
| `db-g1-small` | 50 | All three apps at once in a demo |
| 1 processor, 3.75 GB | 100 | Real use with a whole school |

- Google doesn't recommend the first two for real use, and promises no uptime for them. The third costs about 55 US dollars a month. To change the size, which restarts
  the database: `gcloud sql instances patch hallpass --tier=db-g1-small`, or `--cpu=1 --memory=3840MiB` for the third.
- `maxInstances` in `apphosting.yaml` is 2. To use more connections per copy, add `?connection_limit=8` to the end of the address in the secret.

## When something goes wrong

| What you see | Likely cause |
| --- | --- |
| The rollout fails, and the log says `Cloud SQL ... can't be used` | `INSTANCE_CONNECTION_NAME` is wrong, or step 3 or 4 is missing |
| `DATABASE_URL must have the host localhost` | The secret has the address of another database |
| The rollout works, but every page says the service is busy, and there is no `Cloud SQL` in the log | `INSTANCE_CONNECTION_NAME` isn't set |
| `No connection to Cloud SQL` in the log | The database is restarting, stopped or full |
| Logins go to the wrong address, or requests are refused | `NEXTAUTH_URL` isn't exactly the address in the browser |

## Good to know

- **The first visit is slow** after a quiet time, because the app sleeps. `minInstances: 1` in `apphosting.yaml` keeps it awake and costs more.
- **Backups** are made every night. Try to restore one before real use. A restore changes the databases of all apps on the server.
- **Real use:** give the app its own database server, not one with demos on it. The user of one app can reach the other databases on the same server.
- **Another PostgreSQL**, for example on your own computer or at Neon: leave `INSTANCE_CONNECTION_NAME` out, and put the normal address in `DATABASE_URL`.
- **Another hosting:** set `CLIENT_IP_HEADER` to the header in which that company always writes the visitor's address itself. If there is none, leave it out.
- **Own address**, such as `passes.school.org`: add it in the console, change `NEXTAUTH_URL`, and do step 9 again.

## Self-hosting, data ownership, and maintenance

Each school deploys and **self-hosts its own instance and database** under the MIT License (`LICENSE`). The school owns and controls all of its data — the project authors do not host it, access it, or provide ongoing patching or SLA support. Your IT team owns reviewing the code, updating dependencies, configuring backups, and securing the deployment.

## Requirements and environment variables

- **Node.js:** `>=22 <25` (per `package.json` `engines`; CI runs Node `24`).
- **Env file location:** local scripts (`scripts/db-target.js`, `create-admin.js`, `unlock-login.js`, `prisma.js`, `seed.js`) load `.env` — **not** `.env.local`.
- **Sessions:** JWT sessions with a hard 12-hour lifetime (`SESSION_MAX_AGE_SECONDS`), re-checked against the database on every request. Changing a password increments `tokenVersion` and signs out all existing sessions. A per-app `app` claim prevents a session cookie from working across STA, TA, and STDA.

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | PostgreSQL connection URL. When `INSTANCE_CONNECTION_NAME` is set, host must be `localhost` with no port (and no `?host=` query param). |
| `NEXTAUTH_SECRET` | Yes | — | Random secret signing session JWTs. Give every app its own unique value. |
| `NEXTAUTH_URL` | Yes (prod) | `http://localhost:<port>` | Full public origin (e.g. `https://passes.school.org`), no trailing slash. |
| `INSTANCE_CONNECTION_NAME` | Cloud SQL only | Unset | Format `project:region:instance`. Leave unset for standard/local/managed PostgreSQL. |
| `SCHOOL_TIME_ZONE` | No | `America/New_York` | IANA timezone name. A typo breaks `next build` (`Invalid time zone specified`). |
| `CLIENT_IP_HEADER` | No | Unset | Header name the host always overwrites with the client IP (`x-fah-client-ip` on App Hosting). Leave unset unless your proxy guarantees it. |
| `DEMO_MODE` | No | `false` | Set `"true"` **only** on fake-data demos (shows demo credentials and warning banner). |
| `ALLOW_DEMO_SEED` | Seed only | Unset | Must be `"true"` for `npm run seed` to execute. |
| `DEMO_SEED_TARGET` | Seed only | Unset | Must match `user@host[:port]/database` (or `user@project:region:instance/database` for Cloud SQL) exactly. |

## Cloud assumptions (`apphosting.yaml` and `lib/cloud-sql.js`)

The Firebase/Cloud SQL files are **optional**:

- **`apphosting.yaml`** assumes Firebase App Hosting with Google Secret Manager secrets (`<APP>_DATABASE_URL`, `<APP>_NEXTAUTH_SECRET`), `CLIENT_IP_HEADER: x-fah-client-ip`, `SCHOOL_TIME_ZONE: America/New_York`, and `maxInstances: 2` (sized for `db-f1-micro`'s 25-connection cap with 4 connections per instance).
- **`lib/cloud-sql.js`** is invoked by `instrumentation.ts` once at server startup (and by `scripts/prisma.js` / `scripts/db-target.js`).
  - When `INSTANCE_CONNECTION_NAME` is **unset**, it returns immediately and Prisma connects straight to `DATABASE_URL` — so local Postgres, Docker, Neon, Supabase, RDS, or school-hosted Postgres all work out of the box.
  - When `INSTANCE_CONNECTION_NAME` is **set**, it validates `DATABASE_URL`, opens Google's encrypted Cloud SQL connector, starts a loopback proxy on `127.0.0.1` (random free port, `sslmode=disable` on loopback only), defaults `connection_limit=4` and `connect_timeout=10`, and exits non-zero on misconfiguration so bad rollouts fail fast.
- **Deploying on another host (Docker, VM, Railway, Render, Vercel, etc.):** leave `INSTANCE_CONNECTION_NAME` unset, set a normal `DATABASE_URL` (with `?sslmode=require` if needed), ignore or remove `apphosting.yaml`, set `CLIENT_IP_HEADER` only if your proxy always overwrites it, then run `npm ci`, `npx prisma migrate deploy`, `node scripts/create-admin.js`, `npm run build`, and `npm start` on Node `>=22 <25`.
