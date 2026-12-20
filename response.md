# Life OS — Phase 3: Database migration implementation plan

This is a plan only. No SQL, migration files, or project files were written. Implementation waits for approval.

Sources of truth: the approved backend architecture in `architecturePreparation.MD`, `AGENTS.md`, `docs/PRD.md`, and `docs/TECHNICAL_SPEC.md`. Where those documents still show an earlier sketch, the approved architecture wins. This revision applies the Phase 3 plan corrections for the owner allowlist, timezone, progress-photo deletion, and RLS.

Current backend state: `supabase/config.jsonc` exists, `api.max_rows` is 1000, Postgres major version is 15, and `supabase/migrations/` and `supabase/functions/` are empty.

Phase 3 implements the database, RLS, storage, views, RPCs, auth hooks, and Edge Functions. Mobile and website product screens stay out of this phase.

## Corrections applied in this revision

1. **Owner allowlist.** `owner_allowlist` is the only source used to verify the owner email. `OWNER_GOOGLE_EMAIL` is removed from the verification path.
2. **Timezone.** The first owner profile is created with `timezone = 'Asia/Kolkata'`. Analytics and date grouping use `profiles.timezone`.
3. **Progress-photo deletion.** Deleting a photo record also deletes its `gym-progress` object. Failure and retry rules are defined. The bucket remains public.
4. **RLS.** Owner checks no longer create recursive policy dependencies. Public read and owner write rules stay in place.

## 1. Migration dependency order

Apply migrations in this order. Later objects depend on earlier ones.

1. Extensions, shared trigger functions, and `owner_allowlist`.
2. `profiles`, with `id` equal to `auth.users.id`.
3. `public_profile`.
4. `activity_presets`, including unique `(id, user_id)`.
5. `activities`, including the composite preset foreign key.
6. `sleep_logs` and `morning_workouts`.
7. `habits`, including unique `(id, user_id)`, then `habit_logs`.
8. `gym_attendance` and `progress_photos`.
9. `monthly_reports` with unique `(id, user_id)` and without version foreign keys, then `monthly_report_versions` with composite foreign key `(report_id, user_id)`, then add `current_version_id` and `published_version_id` with same-report foreign keys.
10. Indexes, check constraints, and `updated_at` triggers that were not created with the tables.
11. Enable RLS, then create grants and policies. Create owner-check helpers that do not recurse.
12. Storage buckets and storage policies.
13. Supporting views and analytics RPCs, including `v_published_reports`.
14. Auth hooks and Edge Functions, including `delete-progress-photo`.
15. Allowlist seed and habit seed. Habit seed runs only after the owner `profiles` row exists.

`monthly_reports` and `monthly_report_versions` form a cycle. Create the report row first, insert the version, then point the report at that version.

Habit seed names remain: Klimless, No smoking, No social media scrolling, Gym. Seed them for the owner only.

Keep each migration reversible in local development. Do not raise `api.max_rows` above 1000.

Do not add `OWNER_GOOGLE_EMAIL` to client or server environment examples as an owner-verification source.

## 2. Database tables, columns, and relationships

`profiles.id` equals the owner’s `auth.users.id`. Every owner-owned table references `profiles.id`.

### `owner_allowlist`

| Column | Type | Rules |
|---|---|---|
| `email` | text PK | normalized Google email |
| `created_at` | timestamptz | required |

This table is the single authoritative source for owner email verification.

Why this source was chosen:

- Before User Created hooks, profile provisioning, Edge Functions, and database checks can all read the same row.
- Postgres RLS and SQL functions cannot read Edge Function environment variables.
- A table plus `OWNER_GOOGLE_EMAIL` would create two values that can drift.
- An empty table keeps owner access closed until the real email is inserted during authentication setup.
- The real address is still not invented in this plan and is not committed as a guessed value.

`OWNER_GOOGLE_EMAIL` is not used for signup rejection, profile provisioning, RLS, or Edge Function authorization.

The table has no client grants. Only privileged server paths read it: the Before User Created hook, `provision-owner-profile`, and other Edge Functions that must confirm the owner email.

Until one allowlist row exists, no Google account can become the owner.

### `profiles`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | FK to `auth.users.id` |
| `name` | text | nullable |
| `email` | text | unique, required |
| `avatar_url` | text | nullable |
| `timezone` | text | required IANA timezone; initial value `Asia/Kolkata` |
| `created_at`, `updated_at` | timestamptz | required |

Owner-only. Not a public journey record.

`provision-owner-profile` writes `timezone = 'Asia/Kolkata'` when it creates the first owner profile. Later owner updates may change `timezone` to another valid IANA name. Analytics, date grouping, midnight splits, week boundaries, and the progress-photo countdown all read `profiles.timezone`. They do not use the device timezone or a hardcoded zone after the profile exists.

### `public_profile`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id`, unique |
| `headline` | text | |
| `introduction` | text | public only when published |
| `current_focus` | text | |
| `social_links` | jsonb | validated array |
| `is_published` | boolean | default false |
| `updated_at` | timestamptz | |

`social_links` is a JSON array of objects with non-empty `platform`, `label`, and absolute `https` `url`.

### `activity_presets`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `workstream` | text | `career` or `startup` |
| `name` | text | required |
| `description` | text | nullable |
| `is_active` | boolean | inactive presets cannot be selected for new activities |
| `created_at`, `updated_at` | timestamptz | |

Unique `(id, user_id)`.

### `activities`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `preset_id` | uuid | nullable |
| `workstream` | text | stored on the activity |
| `preset_name_snapshot` | text | frozen at save |
| `title` | text | frozen historical title |
| `description` | text | nullable |
| `notes` | text | nullable |
| `activity_date` | date | profile-timezone calendar date |
| `duration_minutes` | integer | effective duration |
| `started_at`, `ended_at` | timestamptz | nullable |
| `overlap_confirmed` | boolean | true only after explicit confirmation |
| `is_milestone` | boolean | default false |
| `created_at`, `updated_at` | timestamptz | |

`(preset_id, user_id)` references `activity_presets (id, user_id)` with `MATCH SIMPLE`. A null `preset_id` skips that check.

Preset deletion nulls matching `activities.preset_id`, then deletes the preset. Snapshots, title, workstream, and `is_milestone` stay unchanged. PostgreSQL 15 `ON DELETE SET NULL (preset_id)` remains an equivalent alternative.

### `sleep_logs`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `sleep_date` | date | date the sleep period began |
| `bedtime_at` | timestamptz | nullable |
| `phone_off` | boolean | nullable |
| `wake_at` | timestamptz | nullable |
| `created_at`, `updated_at` | timestamptz | |

Unique `(user_id, sleep_date)`. Duration is calculated only when both timestamps exist.

### `morning_workouts`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `activity_date` | date | |
| `completed` | boolean | true completed, false not completed |
| `activity_description` | text | nullable |
| `created_at`, `updated_at` | timestamptz | |

Unique `(user_id, activity_date)`. No row means not recorded.

### `habits`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `name` | text | |
| `is_active` | boolean | |
| `created_at`, `updated_at` | timestamptz | |

Unique `(id, user_id)`. Deactivation preserves logs.

### `habit_logs`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `habit_id` | uuid | composite FK with `user_id` |
| `activity_date` | date | |
| `status` | text | `completed` or `not_completed` |
| `created_at`, `updated_at` | timestamptz | |

`(habit_id, user_id)` references `habits (id, user_id)` with `ON DELETE RESTRICT`. Unique `(habit_id, activity_date)`. No row means not recorded.

### `gym_attendance`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `attendance_date` | date | |
| `attended` | boolean | true attended, false did not attend |
| `duration_minutes` | integer | optional |
| `notes` | text | optional |
| `created_at`, `updated_at` | timestamptz | |

Unique `(user_id, attendance_date)`. No row means not recorded.

### `progress_photos`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `storage_path` | text | unique object path in `gym-progress` |
| `captured_at` | timestamptz | chronology and display |
| `uploaded_at` | timestamptz | successful upload time used by the countdown |
| `weight_kg` | numeric | optional kilograms |
| `notes` | text | optional |
| `created_at` | timestamptz | row creation time; not the countdown source |

Direct client insert is denied. `finalize-progress-photo` creates the row after verifying the storage object. Direct client delete is denied. `delete-progress-photo` deletes the storage object and the metadata row together. `uploaded_at`, `storage_path`, and `user_id` stay immutable after insert.

### `monthly_reports`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid | FK to `profiles.id` |
| `report_month` | date | first day of the month |
| `status` | text | `awaiting_review`, `published`, or `unpublished` |
| `current_version_id` | uuid | version under review or currently published |
| `published_version_id` | uuid | nullable; last published version |
| `published_at` | timestamptz | nullable |
| `created_at`, `updated_at` | timestamptz | |

Unique `(user_id, report_month)`. Unique `(id, user_id)` so report versions can reference a report owned by the same user. Title and description stay off this table.

`current_version_id` and `published_version_id` must belong to the same report. Enforce that with unique `(id, report_id)` on `monthly_report_versions` and composite foreign keys from `(current_version_id, id)` and `(published_version_id, id)` to `(id, report_id)`.

### `monthly_report_versions`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | |
| `report_id` | uuid | part of the composite FK with `user_id` |
| `user_id` | uuid | FK to `profiles.id`, and part of the composite FK to the parent report |
| `version_number` | integer | starts at 1, unique per report |
| `staging_storage_path` | text | unique private PDF path |
| `public_storage_path` | text | null unless this version currently has a public copy |
| `generated_title`, `generated_description` | text | generator defaults |
| `reviewed_title`, `reviewed_description` | text | owner-reviewed metadata for this version |
| `file_size_bytes` | bigint | nullable |
| `uploaded_at`, `created_at` | timestamptz | |

`(report_id, user_id)` references `monthly_reports (id, user_id)` with `ON DELETE RESTRICT`. This enforces at database level that a report version belongs to the same owner as its parent report.

Unique `(id, report_id)` so report version pointers cannot reference another report’s version.

Life dimensions remain application constants: Body, Work, Startup, Mind, Soul. Milestones remain `activities.is_milestone = true`.

## 3. Constraints, indexes, and triggers

### Constraints

- UUID primary keys, generated by the database.
- Owner foreign keys reference `profiles.id`.
- `profiles.id` references `auth.users.id`.
- Composite unique keys: `activity_presets (id, user_id)`, `habits (id, user_id)`, `monthly_reports (id, user_id)`, `monthly_report_versions (id, report_id)`.
- Composite foreign keys: activities to presets, habit logs to habits, report versions to parent reports of the same owner, report version pointers to versions of the same report.
- `monthly_report_versions (report_id, user_id)` references `monthly_reports (id, user_id)` with `ON DELETE RESTRICT`.
- Unique keys: profile email, public-profile owner, sleep date, workout date, gym date, habit log date, report month, report version number, progress-photo storage path.
- Checks:
  - workstream in `career`, `startup`
  - habit status in `completed`, `not_completed`
  - report status in `awaiting_review`, `published`, `unpublished`
  - `duration_minutes > 0` where a duration is stored
  - gym `duration_minutes` is null or positive
  - if both activity timestamps exist, `ended_at > started_at` and `duration_minutes = floor(elapsed_seconds / 60)` and that result is at least 1
  - if activity timestamps are absent, `duration_minutes` is the positive manual value
  - `social_links` structure
  - `report_month` is the first day of a month
  - `profiles.timezone` is a valid IANA timezone
  - `progress_photos.storage_path` is non-empty
  - published reports have `published_version_id` and `published_at`
- `habit_logs` and `monthly_report_versions` use `ON DELETE RESTRICT`.

Seconds are truncated. `90` seconds becomes `1` minute. `59` seconds is rejected. Database checks and application validators use this same floor rule.

### Indexes

- `(user_id, activity_date)` on activities, workouts, habit logs
- `(user_id, sleep_date)`
- `(user_id, attendance_date)`
- `(user_id, captured_at desc)` and `(user_id, uploaded_at desc)` on progress photos
- `(user_id, report_month)`
- `(report_id, version_number)`
- partial index on `monthly_reports` where `status = 'published'`
- unique `progress_photos.storage_path`

### Triggers

- `updated_at` trigger on every table that has that column.
- Immutability trigger on `progress_photos` so `uploaded_at`, `storage_path`, and `user_id` cannot change after insert.
- Preset-deletion trigger or transactional function: null matching `preset_id`, then delete the preset.
- No trigger inserts `profiles` before `auth.users` exists.
- No trigger reads `OWNER_GOOGLE_EMAIL`.

## 4. Row Level Security policies and grants

Enable RLS on every application table. Deny by default. Grant table privileges only as needed, then restrict rows with policies.

### Owner verification without recursive RLS

Owner access has two independent checks:

1. Privileged server paths verify the Google email against `owner_allowlist`.
2. Database policies verify that the caller is the provisioned owner.

RLS does not query `owner_allowlist`. That table has no `anon` or `authenticated` grants, so a policy that selected from it would fail or require a privileged bypass.

RLS also does not use a `profiles` policy that selects from `profiles` again.

| Object | Policy rule |
|---|---|
| `profiles` select and update | `auth.uid() = id` |
| `profiles` insert | no client insert; `provision-owner-profile` creates the row |
| Other owner-owned tables | `auth.uid() = user_id` and a non-recursive owner-profile existence check |
| Public journey tables | `anon` and `authenticated` may select; no public write |

The owner-profile existence check is a `STABLE` `SECURITY INVOKER` helper, or an equivalent `EXISTS` subquery, that looks up `profiles.id = auth.uid()`. That lookup uses the `profiles` select policy `auth.uid() = id`. The `profiles` policy does not call the helper. That avoids recursion.

If the helper were `SECURITY DEFINER`, it would bypass RLS. That is not used for ordinary owner checks.

Public read policies do not call the owner helper. Visitors can still read saved journey rows, published public-profile fields, saved progress photos, and `v_published_reports`.

A signed-in user with no `profiles` row fails the owner existence check and cannot write. A provisioned owner can write only rows whose `user_id` equals `auth.uid()`.

### Access matrix

| Table | Owner | Public visitor |
|---|---|---|
| `owner_allowlist` | no client access | no access |
| `profiles` | select and update own row | no access |
| `public_profile` | select, insert, update own row | select only if `is_published = true` |
| `activity_presets` | full access to own rows | no access |
| `activities` | full access to own rows | select |
| `sleep_logs` | full access to own rows | select |
| `morning_workouts` | full access to own rows | select |
| `habits` | full access to own rows | select |
| `habit_logs` | full access to own rows | select |
| `gym_attendance` | full access to own rows | select |
| `progress_photos` | select and update own rows; no client insert or delete | select successfully saved rows |
| `monthly_reports` | select own rows | select only `status = 'published'` |
| `monthly_report_versions` | select own rows | select only the currently published version, and only `id`, `report_id`, `reviewed_title`, `reviewed_description`, `public_storage_path` |
| `v_published_reports` | select | select |

Report status changes, PDF copies, photo metadata inserts, and photo deletes go through Edge Functions. The owner may update photo `captured_at`, `weight_kg`, and `notes`. Only the authenticated owner can upload, update, or delete progress-photo records.

`v_published_reports` uses `security_invoker = true` and `security_barrier = true`. It returns only:

- `report_month`
- published version `reviewed_title`
- published version `reviewed_description`
- published version `public_storage_path`
- `published_at`

It joins a published logical report to `published_version_id`. Pending, unpublished, and historical versions stay hidden. No `SECURITY DEFINER` view or function is used for this public read path. The view owner must not bypass RLS.

### Function permissions

| Function | `anon` | authenticated owner | privileged server |
|---|---|---|---|
| public summary and list RPCs | execute | execute | execute |
| `check_activity_overlap` | no | execute | execute |
| `save-activity` | no | execute | no |
| `finalize-progress-photo` | no | execute | no |
| `delete-progress-photo` | no | execute | no |
| report review, publish, unpublish, republish, revise | no | execute | no |
| `generate-monthly-report` | no | no | execute with server secret |
| `reject-unauthorized-signup` | no | no | Auth hook only |
| `provision-owner-profile` | no | execute after sign-in | execute |

Analytics RPCs run with the caller’s rights so RLS still applies.

## 5. Supabase Storage buckets and policies

| Bucket | Visibility | Write | Read |
|---|---|---|---|
| `gym-progress` | public | authenticated owner, own prefix | anyone can view uploaded progress photos |
| `monthly-reports-staging` | private | Edge Functions with the service role | owner through a short-lived signed URL |
| `monthly-reports-public` | public | Edge Functions with the service role | anyone, only for the currently published version |

Progress-photo rules for this phase:

- The `gym-progress` bucket is public.
- Anyone can view uploaded progress photos.
- Only the authenticated owner can upload objects under that owner’s prefix.
- Only the authenticated owner can update or delete progress-photo records.
- Photo metadata is created only by `finalize-progress-photo` after the object is verified.
- Photo metadata and its storage object are deleted together by `delete-progress-photo`.
- The public gallery reads successfully saved `progress_photos` rows.
- Direct client delete of a `progress_photos` row is denied, so a record cannot disappear while its public object remains.

### Progress-photo deletion sequence

1. The owner calls `delete-progress-photo` with the photo id.
2. The function authenticates the owner, requires a provisioned owner profile, and loads that owner’s photo row.
3. The function deletes the corresponding object from `gym-progress`.
4. Only after storage deletion succeeds, or the object is already absent, the function deletes the `progress_photos` row.
5. The countdown then uses the latest remaining successful `uploaded_at`.

Storage is deleted before the database row so a public object is not left behind after the record is gone.

### Deletion failure and retry

| Failure | Database row | Storage object | Retry |
|---|---|---|---|
| Photo id not found or not owned by the caller | unchanged | unchanged | none; return not found |
| Storage deletion fails | kept | kept | retry `delete-progress-photo` with the same photo id |
| Storage deletion succeeds, database deletion fails | kept | already removed | retry `delete-progress-photo`; missing object is treated as success, then the row is deleted |
| Both deletions succeed | removed | removed | none |
| Object already absent, row still present | removed on retry | already absent | retry is safe and idempotent |

The function is idempotent for the same photo id. A retry never recreates metadata and never resets the countdown by itself. After a successful delete, the countdown uses the latest remaining `uploaded_at`, or no target if no photos remain.

If a retry finds the row gone and the object gone, it returns success.

Report storage rules:

- Staging path: `{user_id}/{report_id}/{version_id}/staging.pdf`
- Public path: `{user_id}/{report_id}/{version_id}/public-{publish_id}.pdf`
- `publish_id` is unique for each publish or republish.
- A new publish writes a new object and never overwrites a previously published PDF.
- Public report objects use `Cache-Control: public, max-age=60` and are not immutable.
- Unpublish deletes the current public object and clears `public_storage_path`.
- Monthly reports remain private until manually published.
- Staging PDFs stay private. Historical public objects are not left readable after unpublish, except for the documented 60-second cache window.

## 6. Database views and RPC functions

All calendar functions use `profiles.timezone`. The initial value is `Asia/Kolkata`. Missing data is returned as not recorded, never as zero. Summaries are aggregates. Raw lists are paginated with `limit` at most 1000.

Date rules:

- Timestamps are stored in UTC.
- `activity_date`, `sleep_date`, `attendance_date`, report months, week starts, and daily summaries use `profiles.timezone`.
- Daily summaries split timestamped intervals at midnight in `profiles.timezone`.
- The progress-photo countdown adds 30 days to the latest successful `uploaded_at` in `profiles.timezone`.
- Device timezone is not used for grouping or analytics.

### Supporting views

| View | Purpose |
|---|---|
| `v_sleep_complete` | complete bedtime and wake-up pairs |
| `v_activity_effective_minutes` | effective activity duration |
| `v_milestone_activities` | activities with `is_milestone = true` |
| `v_published_reports` | published report metadata only |

These views use `security_invoker = true`. `v_published_reports` also uses `security_barrier = true`.

### RPCs

| Function | Purpose |
|---|---|
| `get_daily_summary(target_date)` | one day of journey data, with timestamped intervals split at profile-timezone midnight |
| `get_weekly_summary(week_start)` | Monday–Sunday summary |
| `get_monthly_summary(year, month)` | month aggregates and marked milestones |
| `get_yearly_summary(year)` | monthly rollups and weighted sleep |
| `get_progress_overview(period)` | 7 days, 30 days, 90 days, or current year |
| `get_progress_photo_countdown()` | latest successful `uploaded_at` and next 30-day target |
| `check_activity_overlap(...)` | conflicting timestamped activities before save |
| `list_journey_records(kind, start_date, end_date, cursor, limit)` | paginated raw records |

Analytics rules preserved:

- Sleep averages use only complete timestamp pairs.
- Habit consistency is `completed / (completed + not_completed)`. Missing logs are excluded.
- Gym counts use `attended = true` only.
- Career totals union timestamped Career intervals, then add Career duration-only minutes.
- Startup totals union timestamped Startup intervals, then add Startup duration-only minutes.
- Combined totals union all timestamped Career and Startup intervals together, then add both workstreams’ duration-only minutes in full.
- Duration-only records cannot be overlap-deduplicated.
- Yearly sleep is the weighted average of valid nights.
- Countdown uses the latest successful `uploaded_at`, plus 30 days in the profile timezone. Gym attendance is not used.

## 7. Google OAuth owner authentication and provisioning hooks

Google OAuth is the only owner sign-in method. The website never signs visitors in. Clients use only the anon key plus, on mobile, the owner session.

Lifecycle:

1. `reject-unauthorized-signup` runs as the Before User Created hook. It normalizes the Google email and looks it up in `owner_allowlist`. If the table is empty, or the email is not present, account creation is rejected. This step does not insert `profiles`.
2. After successful authentication, and only after `auth.users` exists, `provision-owner-profile` creates the owner `profiles` row when the authenticated email matches `owner_allowlist`. The new profile receives `timezone = 'Asia/Kolkata'`.
3. RLS independently requires `auth.uid()` to match the row owner and an existing owner profile. RLS does not re-read the allowlist.

Additional preserved rules:

- Until `owner_allowlist` contains the owner email, owner access stays closed.
- A non-allowlisted Google account receives no owner profile and no owner write access.
- If a non-allowlisted Auth user already exists, access remains denied and the Auth user is not deleted automatically.
- Local `config.jsonc` currently has signup enabled and no Google provider. Auth configuration is part of implementation, after this plan is approved.
- Redirect URLs remain deferred until authentication configuration.
- `OWNER_GOOGLE_EMAIL` is not consulted.

Habit seed runs after the owner profile exists, either at the end of provisioning or as a follow-up step keyed to that profile.

The allowlist row is inserted only during authentication setup, through a privileged server path. It is not exposed to clients.

## 8. Required Supabase Edge Functions

| Function | Caller | Responsibility |
|---|---|---|
| `reject-unauthorized-signup` | Before User Created hook | Reject emails that are absent from `owner_allowlist`, including when the table is empty. Do not insert a profile. |
| `provision-owner-profile` | after successful authentication | Create the owner profile only after `auth.users` exists and the email matches `owner_allowlist`. Set `timezone` to `Asia/Kolkata`. |
| `save-activity` | owner | Validate the floor-minute duration rule, detect overlap, require confirmation, store snapshots. |
| `finalize-progress-photo` | owner | Verify the `gym-progress` object exists and belongs to the owner, then insert `progress_photos` and set `uploaded_at`. Create no row if verification fails. |
| `delete-progress-photo` | owner | Delete the `gym-progress` object, then delete the metadata row. Retry safely if either step fails. |
| `generate-monthly-report` | future scheduler or privileged caller | Create a pending version when the month is not published. Require a server secret. Do not publish. |
| `revise-monthly-report` | owner | Explicitly regenerate an unpublished, previously published report as a new review version. |
| `update-report-review` | owner | Edit the current awaiting-review version’s reviewed title and description. |
| `publish-monthly-report` | owner | Write a new unique public PDF object and mark the current version published. |
| `unpublish-monthly-report` | owner | Delete the current public PDF and mark unpublished. |
| `republish-monthly-report` | owner | Write a new unique public PDF from the previously published version’s staging copy. |

Photo finalisation sequence:

1. The owner uploads the image to `gym-progress`.
2. The client calls `finalize-progress-photo` with the object path, `captured_at`, and optional weight and notes.
3. The function authenticates the owner and requires a provisioned owner profile.
4. The function verifies that the object exists and belongs to the caller.
5. Only then does it insert the metadata row and set `uploaded_at` to server time.

A failed upload, missing object, or failed finalisation creates no metadata row and does not reset the countdown.

Report lifecycle preserved:

- Generation never publishes.
- A published month is not regenerated automatically.
- Pending regeneration creates a new version and leaves any previously published version intact.
- Publish, unpublish, and republish are manual owner actions.
- No scheduler is selected in this phase. `generate-monthly-report` remains invokable with `REPORT_GENERATION_SECRET`.

Service-role keys and the generation secret stay in Edge Functions and server configuration. They do not appear in `EXPO_PUBLIC_*` or `NEXT_PUBLIC_*`.

## 9. Testing strategy

Run tests against a local Supabase stack after migrations apply cleanly from empty.

### Migration and schema tests

- Fresh apply succeeds in dependency order.
- Re-apply or reset returns to a known empty state, then applies again.
- Foreign keys, unique keys, and checks reject invalid rows.
- Composite ownership rejects an activity or habit log that points at another user’s preset or habit.
- Inserting a `monthly_report_versions` row whose `report_id` belongs to one owner and whose `user_id` belongs to another owner is rejected by the composite foreign key.
- Report version pointers reject a version that belongs to another report.
- Preset deletion leaves historical activities intact with a null `preset_id`.
- Habit deletion is blocked while logs exist.
- Duration floor rule accepts `90` seconds as `1` minute and rejects `59` seconds.
- `social_links` rejects non-`https` URLs and incomplete objects.
- A new owner profile receives `timezone = 'Asia/Kolkata'`.

### Security tests

- `anon` can read saved journey rows, published public profile fields, saved progress photos, and `v_published_reports`.
- `anon` cannot read `profiles`, `owner_allowlist`, presets, unpublished reports, staging paths, generated report metadata, or historical versions.
- `anon` cannot insert, update, or delete any application row.
- A signed-in non-owner cannot write, even if an Auth user exists.
- A signed-in user with no profile cannot write.
- Owner policies do not recurse when reading or writing `profiles` or child tables.
- The owner cannot insert or delete `progress_photos` directly.
- The owner cannot change `uploaded_at`, `storage_path`, or `user_id` on a photo row.
- `v_published_reports` returns no row for `awaiting_review` or `unpublished` months.
- Direct `anon` select on `monthly_report_versions` cannot see staging paths or unpublished versions.
- The public view does not bypass RLS.
- Service-role credentials are absent from mobile and website env examples.
- No verification path reads `OWNER_GOOGLE_EMAIL`.

### Storage tests

- Anyone can read an uploaded `gym-progress` object.
- Only the authenticated owner can upload, and only under the owner prefix.
- A non-owner cannot upload, update, or delete progress-photo objects or records.
- `delete-progress-photo` removes both the metadata row and the `gym-progress` object.
- If storage deletion fails, the metadata row remains and a retry can complete the delete.
- If storage deletion succeeds and database deletion fails, a retry treats the missing object as success and removes the row.
- Staging report PDFs are private.
- A public report PDF is readable only while that version is currently published.
- Unpublish removes origin access to the public PDF, subject to the 60-second cache window.
- A failed photo finalisation leaves the countdown unchanged.

### Data-integrity and analytics tests

- Missing sleep, workout, habit, and gym rows remain absent and are reported as not recorded.
- Incomplete sleep pairs stay visible and are excluded from averages.
- Overlapping timestamped activities require explicit confirmation.
- Career and Startup unions do not double-count overlapping minutes.
- Combined totals union across both workstreams.
- Duration-only minutes are added in full.
- Intervals that cross midnight split across both `Asia/Kolkata` dates for the initial profile.
- Analytics continue to follow `profiles.timezone` if the owner later changes that value.
- Countdown uses `uploaded_at`, not `captured_at` or gym attendance.
- Pagination never requires raising `api.max_rows`.

### Auth and function tests

- An empty `owner_allowlist` rejects owner provisioning.
- A non-allowlisted Google email is rejected before user creation when the hook is active.
- Profile creation happens only after `auth.users` exists.
- `generate-monthly-report` creates `awaiting_review` and does not publish.
- Publish, unpublish, and republish follow the approved version lifecycle.

Phase 3 verification also includes applying migrations locally and running the security and integrity tests. Mobile and website end-to-end product flows remain later phases.

## 10. Rollback and recovery strategy

Local development:

- Keep migrations ordered and reviewable.
- Use local database reset to recover from a failed migration during development.
- Re-apply from empty and rerun the test suite.

If a migration fails mid-apply:

- Stop.
- Fix forward with a new migration when the database already contains later objects.
- Use reset only on local or disposable environments.

Storage recovery:

- A failed photo finalisation may leave an orphan `gym-progress` object. The owner can delete that object. The countdown stays unchanged.
- A failed photo delete follows the retry table in section 5. The function is retried with the same photo id until both the object and the row are gone.
- A failed publish must not mark the report published if the public object was not written.
- Unpublish deletes the current public object and leaves the private staging PDF in place.

Auth recovery:

- A rejected signup creates no profile.
- A provisioned owner profile can be recreated only for an email present in `owner_allowlist`, and only after `auth.users` exists.
- Non-allowlisted Auth users, if any remain, stay blocked by RLS.

Production recovery, once a hosted project exists:

- Take a backup before applying migrations.
- Do not reset a hosted database that contains owner data.
- Restore from backup if a migration damages data.
- Rotate any leaked service-role or generation secret immediately.

No production data exists yet. The first implementation target is local Supabase.

## 11. Consistency review

| Area | Result |
|---|---|
| Owner email verification | One source: `owner_allowlist`. `OWNER_GOOGLE_EMAIL` is removed from the plan. |
| Timezone | Initial profile timezone is `Asia/Kolkata`. Analytics use `profiles.timezone`. |
| Progress-photo writes | Insert through `finalize-progress-photo`. Delete through `delete-progress-photo`. Public bucket preserved. |
| RLS recursion | `profiles` policies use `auth.uid() = id` only. Child-table owner checks look up that profile without re-entering a recursive `profiles` policy. |
| Foreign keys | Owner tables reference `profiles.id`. Presets, habits, and report versions use composite same-user keys. `monthly_reports` has unique `(id, user_id)`. `monthly_report_versions (report_id, user_id)` references that key with `ON DELETE RESTRICT`. Version pointers must belong to the same report. |
| Report versions | One logical report per month. A version must belong to the same owner as its parent report. Public metadata comes only from the published version through `v_published_reports`. |
| Storage | `gym-progress` is public. Staging reports are private. Public reports are readable only while currently published. |
| Grants | Clients receive only the table, column, and function privileges listed above. Allowlist and privileged functions stay off `anon`. |
| Function permissions | Public RPCs are executable by visitors. Owner mutations require the authenticated owner. Report generation requires the server secret. |

## Remaining technical blockers

These items do not change the approved architecture. They block a complete live owner setup or need an explicit implementation choice before or during Phase 3.

1. **The real owner Google email is still unset.** `owner_allowlist` stays empty until that address is provided during authentication setup. Schema, RLS, and local tests can still be built.
2. **Google OAuth client ID, secret, and redirect URLs are not configured.** Local `config.jsonc` has no Google provider. Expo and website redirect URLs remain deferred.
3. **No hosted Supabase project is identified in the repository.** Phase 3 can proceed locally. Hosted apply needs a project, secrets, and owner approval.
4. **The reporting scheduler host is still unchosen.** `generate-monthly-report` can be implemented as a privileged invokable function without selecting a scheduler.
5. **Public `gym-progress` reads and saved-row gallery reads still need one storage-policy interpretation.** The bucket is public, and anyone can view uploaded progress photos. The gallery still lists successfully saved metadata rows. Because the bucket is public, an orphan object from a failed finalisation remains readable by direct path until it is deleted. That matches the public-bucket decision.
6. **Before User Created hook behaviour must be verified against the Auth version in use.** Rejection remains server-side against `owner_allowlist`, and RLS remains the independent write barrier if a non-allowlisted Auth user already exists.
7. **Non-allowlisted Auth-user deletion remains deferred** until after OAuth testing.

The earlier timezone-default blocker is resolved by `Asia/Kolkata`. The earlier allowlist duplication is resolved by using `owner_allowlist` alone.

No new product features are included. All previously approved product and architecture decisions are preserved, except that owner email verification now uses only `owner_allowlist`, as required by this correction.

Implementation waits for approval before writing SQL, creating migration files, or changing other project files.
