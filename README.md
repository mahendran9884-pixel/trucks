# Maruthi Transport

Responsive React/Vite customer website and admin dashboard, a FastAPI enquiry API, and Supabase Auth/PostgreSQL with row-level security.

## Project structure

```text
maruthi-transport/
├── .env.example
├── index.html
├── package.json
├── README.md
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── styles.css
│   └── lib/
│       └── supabase.js
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── __init__.py
│       └── main.py
└── supabase/
    └── schema.sql
```

## Requirements

- Windows 10/11 and VS Code
- Node.js 20.19+ or 22.12+ (includes npm)
- Python 3.11+
- A Supabase project

## Setup in VS Code / PowerShell

Open the `maruthi-transport` folder in VS Code, then open **Terminal → New Terminal**.

1. Install Node.js LTS if it is not already installed. From PowerShell, use:

   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```

   Restart VS Code after installation, then check `node --version` and `npm --version`.

2. Install frontend dependencies:

   ```powershell
   npm install
   ```

   If PowerShell blocks `npm.ps1`, call the Windows command shim instead:

   ```powershell
   npm.cmd install
   ```

3. Create the local frontend configuration:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set the Supabase project URL and **publishable/anon key** in `.env`. These are browser-visible values; never use a service-role key here. The contact phone and WhatsApp number are prefilled; update them along with the business email and address as needed. WhatsApp numbers must use international digits only, without `+`.

4. Create a Supabase project. In **Project Settings → API**, copy the project URL and publishable/anon key. Open **SQL Editor**, paste and run [`supabase/schema.sql`](./supabase/schema.sql). It creates the tables, constraints, indexes, triggers, seed catalogue, summary view, and RLS policies. To add newly seeded catalogue items to an existing project, run the updated schema file again; existing catalogue entries are left unchanged.

5. Configure email/password Auth in **Authentication → Providers → Email**. Disable public sign-ups after creating the first admin (or keep them disabled if the project setting allows admin-created users). In **Authentication → URL Configuration**, add the local URL `http://localhost:5173` and production site URL to the allowed redirect URLs.

6. Create the first admin user in **Authentication → Users → Add user**. Require a strong password. Copy the user UUID from the user list. Approve that specific account in **SQL Editor**:

   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-AUTH-USER-UUID-HERE');
   ```

   Approval rows cannot be created or edited by browser users; only trusted Supabase SQL/service administrators can approve accounts. To revoke access:

   ```sql
   delete from public.admin_users where user_id = 'AUTH-USER-UUID-HERE';
   ```

7. Install Python 3.11 if it is not already available:

   ```powershell
   winget install Python.Python.3.11
   ```

   Restart VS Code and verify `py -3.11 --version`.

8. Configure and start FastAPI in a second VS Code terminal:

   ```powershell
   Set-Location .\backend
   Copy-Item .env.example .env
   py -3.11 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

   Edit `backend\.env` with the project URL and the **service_role/secret key** from Supabase. This key is server-only: do not put it in frontend `.env`, commit it, or expose it in browser code. `FRONTEND_ORIGINS` is a comma-separated list, for example `http://localhost:5173`.

   Website enquiries are emailed to `ENQUIRY_EMAIL` (preconfigured in `backend\.env.example`). For Gmail SMTP, enable two-step verification on the sending account, create a Google App Password, and set `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL` in `backend\.env`. The default SMTP host and port use STARTTLS; port `465` uses implicit TLS. Never use your regular Gmail password or put SMTP credentials in the frontend. The API saves each enquiry first, then sends a notification email; if delivery fails, it reports the saved enquiry separately so the customer is not asked to submit it again.

   Start the API:

   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn app.main:api --reload --host 127.0.0.1 --port 8000
   ```

   If virtual-environment activation is blocked by PowerShell execution policy, no activation is needed: run `.venv\Scripts\python.exe` directly as above. The health endpoint is `http://localhost:8000/api/health`.

9. Start Vite in another terminal from the project root:

   ```powershell
   npm run dev
   ```

   If blocked by PowerShell policy, use:

   ```powershell
   npm.cmd run dev
   ```

   Open the URL Vite prints (normally `http://localhost:5173`). Admin sign-in is at `/admin`.

## Admin and data security

- Supabase Auth manages admin email/password sessions.
- The dashboard checks `admin_users` before rendering. This is only a user-experience check: all catalogue/enquiry data operations are also gated by PostgreSQL RLS using `public.is_approved_admin()`.
- Anonymous visitors can read active catalogue entries only. They cannot read enquiries or admin approvals.
- Public enquiry writes happen through FastAPI, which uses its server-side service-role key only to verify the active catalogue item and insert the enquiry. Server-side limits validate lengths, phone/email formats, and request frequency.
- The API's in-memory request limiter is per process. Apply an edge/API-gateway rate limit in production as well, especially when deploying multiple API instances.
- FastAPI responses include baseline browser security headers. Configure the frontend host separately to serve HTTPS and security headers, including a Content Security Policy limited to the site, configured Supabase project, and API origins; HTML metadata cannot replace response headers such as `frame-ancestors`.
- Do not enable public sign-up as a way to grant admin access. Provision Auth accounts and approval rows deliberately.

## Build and manual verification

Build the production frontend:

```powershell
npm run build
```

Check `http://localhost:8000/api/health`, submit the homepage enquiry form with valid details, then verify the received row and status in `/admin`. Try invalid phone/email, omitted required fields, an inactive item, and repeated submissions to confirm useful validation and rate limits. Sign in with the approved account; verify unapproved accounts are denied. Change statuses through all six choices and confirm the saved state after reload. Add, edit, hide, and show catalogue entries; verify hidden items disappear from the public catalogue and enquiry selector. Check phone/email links and WhatsApp links on desktop/mobile; the WhatsApp button needs a configured `VITE_WHATSAPP_NUMBER`.

RLS can also be verified in Supabase SQL Editor with a non-admin authenticated session or via the browser client: enquiry reads/updates and catalogue writes must fail for unapproved users. Do not test this by exposing a service key in the frontend.

## Deployment

- Deploy the frontend as a static Vite site (for example, a static host/CDN). Run `npm run build`, publish `dist`, and provide the `VITE_*` values as build-time environment variables. Set `VITE_API_URL` to the HTTPS API origin.
- Deploy FastAPI to a Python hosting platform. Install `backend/requirements.txt`, run `uvicorn app.main:api --host 0.0.0.0 --port $PORT` (adapt the port syntax to the provider), and set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_ORIGINS` to the deployed site origin(s), `RATE_LIMIT_PER_HOUR`, `ENQUIRY_EMAIL`, and the SMTP settings in the platform's secret/environment settings.
- Configure the production website URL and redirect URL in Supabase Auth. Keep HTTPS enabled.
- Keep the API URL on HTTPS in production. The browser client rejects an insecure API URL when the site itself is served over HTTPS.
- Store the service-role key and SMTP password only in the backend secret manager. Publishable/anon key and public contact details are expected in frontend build variables. Never commit real `.env` files.

## Assumptions

- Chennai coverage is described as Chennai and surrounding areas; exact service radius and contact details are configured by the business.
- Catalogue pricing is quote-based and therefore not shown.
- Approved admins are provisioned by a trusted project owner through Supabase Auth and SQL; there is no self-service role escalation or public admin registration.
- The previous workspace files (if any) are separate from this project and are not required to run this application.
