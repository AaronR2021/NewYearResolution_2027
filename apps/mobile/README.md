# Life OS mobile

Expo SDK 58 application for Life OS.

## Scripts

From the repository root:

```bash
npm run dev:mobile
npm run typecheck:mobile
npm run lint:mobile
npm run doctor:mobile
```

Routes live in `src/app/` and use Expo Router.

The app uses the public values in `.env`:

```bash
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

Unauthenticated users see the Google sign-in screen. After a successful allowlisted Google sign-in, the app calls `provision-owner-profile` and opens the owner tabs.
