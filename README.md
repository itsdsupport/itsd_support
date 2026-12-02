# ITSD Student Support

A responsive Southwestern University PHINMA IT Service Desk portal. Students can request a priority ticket without signing in; administrators use Supabase Auth and an explicit admin allowlist.

## Run locally

1. Install Node.js 20.9 or newer.
2. Copy `.env.example` to `.env.local` and set your Supabase project URL and publishable key.
3. Run the SQL files in `supabase/migrations/` in chronological order in the Supabase SQL Editor.
4. Create an administrator in Supabase Authentication, then run the allowlist insert at the bottom of `202612020001_itsd_ticketing.sql` with that administrator's email.
5. Install and start the app:

   ```bash
   npm install
   npm run dev
   ```

Visit `http://localhost:3000`. Never put a Supabase `service_role` key in a `NEXT_PUBLIC_` variable or in client code. Ticket creation is exposed through a narrowly scoped database function; student browsers cannot read the ticket table.

## Supabase setup

The migrations create the services catalog, ticket storage, admin allowlist, row-level security policies, and a ticket-number function, and remove the retired Admin Sign in service. Public users can read active services and create a ticket only through the validated function. Only allowlisted, signed-in admins can view, update, or remove tickets and manage services.

To authorize an admin after creating the account in Supabase Auth, replace the email in the final SQL snippet and run it in the SQL Editor. Do not enable public sign-ups unless your deployment needs them; administrators can be created from the Supabase dashboard.

## GitHub and Vercel

The GitHub repository is `https://github.com/itsdsupport/itsd_support`. It includes an Actions workflow that checks types and builds the app, plus `vercel.json` for Vercel's Next.js build. Import this repository into Vercel, set the project domain to `itsdsupport.vercel.app`, and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as Vercel environment variables for Preview and Production. The Supabase project URL is prefilled in `.env.example`; use the publishable key from Supabase Project Settings → API Keys. Never use the secret/service-role key in the browser or a `NEXT_PUBLIC_` variable.
