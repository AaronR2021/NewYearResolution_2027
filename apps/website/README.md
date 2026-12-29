# Life OS website

Public Next.js website for Life OS. Visitors do not sign in.

## Scripts

From the repository root:

```bash
npm run dev:website
npm run build:website
npm run typecheck:website
```

The site runs independently of the mobile app.

## Routes

- `/` Home: public profile, progress overview, gym photos, and published reports
- `/journey` My Journey: daily, weekly, monthly, and yearly views
- `/timeline` Timeline: YouTube and Substack links with thumbnail and title
- `/reports` Monthly Reports: published reports only
- `/reports/[month]` Individual published PDF page

The website uses `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` only. Missing records are shown as not recorded.
