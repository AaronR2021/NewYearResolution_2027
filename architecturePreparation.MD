# Life OS — Comparison of the seven technical corrections

This comparison checks the revised architecture against the previous proposal. Unchanged sections are omitted. No migrations or application code were written.

Baseline: the previous final backend architecture proposal, in which the countdown used `captured_at`, preset and habit references used single-column foreign keys, one auth hook both denied accounts and created profiles, report title and description lived on the logical monthly report, analytics unioned overlaps only “per workstream and day”, duration had to equal “whole minutes” with no seconds rule, and public report objects had no unique path or cache rule.

Revised: the corrected proposal saved after the final technical-corrections review.

## 1. Progress-photo countdown

**Requested:** Use `created_at` or a dedicated `uploaded_at` for the 30-day countdown. Keep `captured_at` for chronology and display. Reset the countdown only after a successful upload and metadata record creation.

| Item | Previous proposal | Revised proposal |
|---|---|---|
| Countdown timestamp | Next target was the latest `captured_at` plus 30 days | Next target is the latest successful `uploaded_at` plus 30 days |
| `captured_at` | Present, but also used as the countdown source | Capture time for chronology and display only |
| `uploaded_at` | Absent from `progress_photos` | Dedicated successful-upload timestamp |
| Reset condition | Not tied to both storage success and metadata creation | Resets only after the image object is stored and the metadata row is created |
| Countdown function | “latest upload and next 30-day target”, while the schema used `captured_at` | Reads the latest successful `uploaded_at` |
| Indexes | `(user_id, captured_at desc)` only | Adds `(user_id, uploaded_at desc)` for the countdown |

The schema and countdown source changed as requested. `created_at` was considered and rejected as the countdown source because row creation time is not the successful upload time.

**Later approval correction:** direct client `INSERT` on `progress_photos` is removed. Metadata is created only by `finalize-progress-photo` after that function verifies the `gym-progress` object exists. `uploaded_at` is set only after successful verification and metadata creation. A failed upload or missing object never resets the countdown.

## 2. Ownership integrity

**Requested:** Composite foreign keys so activities can reference only same-user presets, and habit logs can reference only same-user habits. Include the required composite unique constraints.

| Item | Previous proposal | Revised proposal |
|---|---|---|
| `activity_presets` | Primary key `id` only | Adds unique `(id, user_id)` |
| `habits` | Primary key `id` only | Adds unique `(id, user_id)` |
| `activities.preset_id` | Nullable single-column FK, `ON DELETE SET NULL` | Composite FK `(preset_id, user_id)` → `activity_presets (id, user_id)`, `MATCH SIMPLE` |
| `habit_logs.habit_id` | Single-column FK, `ON DELETE RESTRICT` | Composite FK `(habit_id, user_id)` → `habits (id, user_id)`, `ON DELETE RESTRICT` |
| Cross-user reference | Possible if a client supplied another user’s preset or habit id | Rejected by the composite foreign key |

`MATCH SIMPLE` is required because `preset_id` is nullable. After a preset is deleted, historical activities keep a null `preset_id` and remain valid.

**Preset deletion detail:** the revised text says composite `ON DELETE SET NULL` is unused because it would also null `user_id`. That is true for `ON DELETE SET NULL` with no column list. This project’s local config uses PostgreSQL 15, which can null only `preset_id`:

```sql
ON DELETE SET NULL (preset_id)
```

The two-step delete in the revised proposal still works: null matching `preset_id` values, then delete the preset. The PostgreSQL 15 column-list form is an equivalent alternative and keeps the same history-preserving result.

This correction is otherwise resolved.

## 3. Authentication lifecycle

**Requested:** Separate unauthorized-user rejection before account creation from owner profile provisioning after successful authentication. Do not assume a pre-user-creation hook can insert a profile that references a missing `auth.users` row. Keep allowlist enforcement server-side and keep independent RLS.

| Item | Previous proposal | Revised proposal |
|---|---|---|
| Auth hook | One `enforce-owner-allowlist` hook that “creates a profile only for the configured owner email” and denies every other account | Split into `reject-unauthorized-signup` and `provision-owner-profile` |
| Before `auth.users` exists | The single hook mixed denial with profile creation | Before User Created rejects a non-allowlisted or unconfigured email and does not insert `profiles` |
| After authentication | Not separated | Profile creation happens only after `auth.users` exists and the email matches the allowlist |
| RLS | Owner policies required an allowlisted profile | Unchanged in purpose, and now explicitly independent of the signup hook |

Supabase Before User Created runs before the `auth.users` insert, so that hook cannot create `profiles.id = auth.users.id`. The split matches that constraint.

If a non-allowlisted Auth user already exists, the revised proposal still denies access and does not delete the Auth user. That remains a deferred decision.

This correction is resolved at the architecture level. Implementation still has to use the Before User Created rejection contract for the Auth version in use. RLS remains the independent write barrier even if signup rejection is bypassed.

## 4. Report metadata

**Requested:** Make generated and owner-reviewed title and description version-specific. Public report metadata must come exclusively from the currently published version. Regenerating a pending report must not change metadata or files on a previously published version.

| Item | Previous proposal | Revised proposal |
|---|---|---|
| Logical report metadata | `monthly_reports.title` and `description`, editable during review | Those columns are removed. The logical report keeps month, status, version pointers, and `published_at` |
| Version metadata | `generated_title` and `generated_description` only | Adds `reviewed_title` and `reviewed_description` on each version |
| Public metadata source | Public pages read “published logical-report metadata” | Public metadata is the published version’s reviewed title and description |
| Pending regeneration | Inserted a new version and left earlier private PDFs intact, but review edits wrote the shared logical title and description | Regeneration inserts a new version with its own metadata and files, and does not update a previously published version |
| Review edits | `update-report-review` edited title and description on the logical report | Edits apply only to the current awaiting-review version’s reviewed fields |

Moving metadata onto versions fixes the shared-title problem. Regenerating a pending report can no longer overwrite the published version’s title, description, or files.

**Later approval correction:** public report pages read published metadata only through `v_published_reports`, a `security_invoker` and `security_barrier` view. The view returns only report month, the published version’s reviewed title, reviewed description, public PDF path, and publication date. Direct public access to unpublished and historical versions remains denied. The view does not bypass RLS.

## 5. Activity analytics

**Requested:** Career totals union timestamped Career intervals. Startup totals union timestamped Startup intervals. Combined totals union all timestamped intervals across both workstreams, rather than summing Career and Startup totals. Duration-only records stay in their workstream totals and cannot be overlap-deduplicated. Split timestamped intervals at profile-timezone midnight for daily summaries. Document how combined totals handle duration-only records.

| Item | Previous proposal | Revised proposal |
|---|---|---|
| Overlap rule | “Timestamp overlaps are unioned per workstream and day.” | Career unions Career intervals. Startup unions Startup intervals. Combined unions all Career and Startup intervals together |
| Combined total | Not defined. A reader could add Career hours to Startup hours | Combined timestamped time is the cross-workstream union, so a shared minute counts once |
| Duration-only records | Counted only through effective `duration_minutes`, with no overlap rule | Added in full to the workstream total and in full to the combined total. They are not subtracted from the timestamped union |
| Daily split | Daily summary was “one day of journey data” | Timestamped intervals split at profile-timezone midnight. Duration-only records stay on `activity_date` |

Example of the combined change: a Career interval 10:00–11:00 and a Startup interval 10:30–11:30 contribute 60 + 60 = 120 minutes if the workstream totals are added, and 90 minutes in the combined union.

Duration-only handling is now explicit: those records have no interval, so combined totals add both workstreams’ duration-only minutes in full.

This correction is resolved.

## 6. Duration precision

**Requested:** Define how timestamps containing seconds become whole-minute durations. Database and application must use the same rule.

| Item | Previous proposal | Revised proposal |
|---|---|---|
| Timestamp duration | `duration_minutes` “must equal that difference in whole minutes” | `duration_minutes = floor(elapsed_seconds / 60)` |
| Seconds | Undefined. 90 seconds could be read as 1 or 2 minutes | Seconds are truncated. 90 seconds becomes 1 minute |
| Sub-minute intervals | Undefined | A derived duration below 1 minute is rejected. 59 seconds is rejected |
| Shared rule | Application and database were not given one conversion | The database constraint and the application validator use the same floor rule |

This correction is resolved. Manual `duration_minutes` remains in use when timestamps are absent.

## 7. Public report storage

**Requested:** Unique version-specific storage paths. Do not overwrite previously published PDF objects. Specify cache-control behaviour and how unpublishing prevents continued access to old public URLs as far as storage and CDN permit.

| Item | Previous proposal | Revised proposal |
|---|---|---|
| Staging path | “private PDF”, no unique path pattern | `{user_id}/{report_id}/{version_id}/staging.pdf` |
| Public path | Copy into `monthly-reports-public`, no unique path pattern | `{user_id}/{report_id}/{version_id}/public-{publish_id}.pdf` |
| Overwrite | Publish and republish could replace the same public object | Each publish or republish writes a new object and never overwrites an earlier public PDF |
| Republish | “Restores the previously published version’s public copy” | Writes a new unique public object from that version’s staging PDF |
| Cache-control | Unspecified | `Cache-Control: public, max-age=60`, not immutable |
| Unpublish | Deletes the public object and clears `public_storage_path` | Same origin deletion, plus the documented 60-second residual cache window |

After unpublish, the origin no longer serves the deleted object. A CDN or browser may still return a cached copy until `max-age=60` expires. That residual window is the storage/CDN limit.

If stronger revocation is required, the alternative is `Cache-Control: public, max-age=0, must-revalidate`. Public reports would revalidate on each request, and unpublished objects would stop being served as soon as the origin deletion is visible. The revised 60-second cache is a defined tradeoff, and the correction asked for that behaviour to be specified.

This correction is resolved, with the cache window stated as a system limit.

## Correction status

| Correction | Status |
|---|---|
| 1. Progress-photo countdown | Resolved. Countdown uses `uploaded_at`. Direct client insert is denied. `finalize-progress-photo` verifies the storage object before creating metadata. |
| 2. Ownership integrity | Resolved. PostgreSQL 15 `ON DELETE SET NULL (preset_id)` is an equivalent preset-deletion alternative to the two-step delete. |
| 3. Authentication lifecycle | Resolved. Rejection before user creation and profile provisioning after `auth.users` exists are separate. RLS remains independent. |
| 4. Report metadata | Resolved. Metadata is version-specific. Public metadata is read only through `v_published_reports`. Unpublished and historical versions stay hidden. |
| 5. Activity analytics | Resolved. |
| 6. Duration precision | Resolved. |
| 7. Public report storage | Resolved, with a documented 60-second residual cache window after unpublish. |

The two later approval corrections are incorporated in the architecture proposal below. No migration should be written until this proposal is approved.

---

# Life OS — Final backend architecture proposal

This is a design proposal only. No code or migrations were written. The backend is still unimplemented: `supabase/config.jsonc` exists, and `migrations/` and `functions/` are empty. This file now includes the two final architecture approval corrections: progress-photo write enforcement, and published-report public read access.

The proposal was checked against `AGENTS.md`, `docs/PRD.md`, and `docs/TECHNICAL_SPEC.md`. Where those documents still show an earlier sketch, this proposal follows the later approved decisions and records the difference.

## Alignment with the project documents

| Topic | Documents | This proposal |
|---|---|---|
| Journey visibility | PRD and technical specification give visitors read-only access to personal records | Saved journey rows are public immediately |
| Public profile | Specification includes `is_published` | Kept. Introduction and social links are public only when `is_published = true` |
| Missing records | PRD: absence is not recorded, not failure | No `not_recorded` rows are stored |
| Reports | One report concept, statuses `awaiting_review`, `published`, `unpublished` | One logical report per month, with preserved versions |
| Report files | Specification lists one `storage_path` | Each version has a private staging path and an optional public path |
| Milestones | PRD: actual milestones from recorded activities | `activities.is_milestone`; no milestones table |
| Analytics | Views and RPCs | Summaries use aggregation functions; raw lists are paginated |
| `api.max_rows` | Current config is 1000 | Left at 1000 |
| Owner access | Single owner, Google OAuth | Server-side allowlist; email value deferred |
| Scheduler | Host not chosen | Generation is invokable; no scheduler is selected |

## Approved rules

- Sleep, workouts, activities, habits, gym attendance, and progress photos are publicly readable as soon as they are saved.
- A missing row means not recorded.
- Gym attendance keeps optional `duration_minutes` and `notes`.
- Timestamped overlaps produce a warning. Saving requires explicit confirmation.
- If start and end timestamps exist, duration is calculated from them. Otherwise the manual `duration_minutes` is used.
- Early progress-photo uploads are allowed. The countdown uses the latest successful `uploaded_at` after both object storage and metadata creation succeed. Direct client insert on `progress_photos` is denied. Metadata is created only by `finalize-progress-photo` after that function verifies the `gym-progress` object exists. `captured_at` is for chronology and display. Weight is stored in kilograms.
- Public report metadata is read only through `v_published_reports`. That view exposes report month, the published version’s reviewed title, reviewed description, public PDF path, and publication date.
- Preset deletion or edit does not rewrite historical activities.
- Habit deactivation preserves habit logs.
- Life dimensions are the fixed categories Body, Work, Startup, Mind, and Soul.
- Calendar calculations use `profiles.timezone`.
- Only the owner can write. The website is read-only.
- Privileged credentials stay off clients.
- Unpublished report PDFs stay in private storage.
- Public report access is limited to the currently published version.

## Database schema and relationships

`profiles.id` equals the owner’s `auth.users.id`.

```text
auth.users
    │
    ▼
profiles
    ├── 1 public_profile
    ├── * activity_presets
    ├── * activities
    ├── * sleep_logs
    ├── * morning_workouts
    ├── * habits
    │       └── * habit_logs
    ├── * gym_attendance
    ├── * progress_photos
    └── * monthly_reports
            └── * monthly_report_versions

activity_presets 1 ── * activities
owner_allowlist          private; no client access
```

Life dimensions are application constants. Milestones are activity rows with `is_milestone = true`.

### owner_allowlist

| Column | Type | Notes |
|---|---|---|
| email | text PK | normalized Google email |
| created_at | timestamptz | |

Configuration placeholder: `OWNER_GOOGLE_EMAIL`. The real address is not chosen yet and must not be invented. Until that value is configured, no Google account can become the owner.

### profiles

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | FK to `auth.users.id` |
| name | text | nullable |
| email | text | unique |
| avatar_url | text | nullable |
| timezone | text | required IANA timezone |
| created_at, updated_at | timestamptz | |

Owner-only. Not a public journey record.

### public_profile

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid | FK to `profiles.id`, unique |
| headline | text | |
| introduction | text | public only when published |
| current_focus | text | |
| social_links | jsonb | validated array, public only when published |
| is_published | boolean | default false |
| updated_at | timestamptz | |

`social_links` must be a JSON array of objects:

```json
[
  {
    "platform": "Instagram",
    "label": "Journey",
    "url": "https://..."
  }
]
```

Each object requires non-empty `platform`, `label`, and `url`. `url` must be an absolute `https` URL. Invalid arrays are rejected on write.

### activity_presets

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| workstream | text | `career` or `startup` |
| name | text | |
| description | text | nullable |
| is_active | boolean | inactive presets cannot be selected for new activities |
| created_at, updated_at | timestamptz | |

Unique `(id, user_id)` so activities can reference a preset owned by the same user.

### activities

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| preset_id | uuid | nullable; composite FK with `user_id` |
| workstream | text | stored on the activity |
| preset_name_snapshot | text | frozen at save |
| title | text | frozen historical title |
| description | text | nullable |
| notes | text | nullable |
| activity_date | date | profile-timezone calendar date |
| duration_minutes | integer | effective duration |
| started_at | timestamptz | nullable |
| ended_at | timestamptz | nullable |
| overlap_confirmed | boolean | true only after explicit confirmation |
| is_milestone | boolean | default false |
| created_at, updated_at | timestamptz | |

`(preset_id, user_id)` references `activity_presets (id, user_id)` with `MATCH SIMPLE`. When `preset_id` is null, the composite foreign key is not checked.

If both timestamps exist, `ended_at` must be after `started_at`, and `duration_minutes` must equal `floor(elapsed_seconds / 60)`. A derived duration below 1 is rejected. Otherwise `duration_minutes` is the positive manual value.

Preset deletion first sets matching `activities.preset_id` to null, then deletes the preset. Snapshots, title, workstream, and the milestone flag stay unchanged. Composite `ON DELETE SET NULL` is not used, because it would also null `user_id`.

Milestone displays show only rows with `is_milestone = true`, using title, activity date, workstream, and description.

### sleep_logs

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| sleep_date | date | date the sleep period began |
| bedtime_at | timestamptz | nullable |
| phone_off | boolean | nullable |
| wake_at | timestamptz | nullable |
| created_at, updated_at | timestamptz | |

Unique `(user_id, sleep_date)`. Duration is calculated only when both timestamps exist. Incomplete pairs stay visible and are excluded from averages.

### morning_workouts

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| activity_date | date | |
| completed | boolean | true completed, false not completed |
| activity_description | text | nullable |
| created_at, updated_at | timestamptz | |

Unique `(user_id, activity_date)`. No row means not recorded.

### habits

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| name | text | |
| is_active | boolean | |
| created_at, updated_at | timestamptz | |

Unique `(id, user_id)` so habit logs can reference a habit owned by the same user. Seeded names: Klimless, No smoking, No social media scrolling, Gym. Deactivation leaves logs in place.

### habit_logs

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| habit_id | uuid | composite FK with `user_id`, `ON DELETE RESTRICT` |
| activity_date | date | |
| status | text | `completed` or `not_completed` |
| created_at, updated_at | timestamptz | |

`(habit_id, user_id)` references `habits (id, user_id)`. Unique `(habit_id, activity_date)`. No row means not recorded.

### gym_attendance

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| attendance_date | date | |
| attended | boolean | true attended, false did not attend |
| duration_minutes | integer | optional |
| notes | text | optional |
| created_at, updated_at | timestamptz | |

Unique `(user_id, attendance_date)`. No row means not recorded.

### progress_photos

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| storage_path | text | object path in `gym-progress` |
| captured_at | timestamptz | capture time for chronology and display |
| uploaded_at | timestamptz | successful upload time used by the countdown |
| weight_kg | numeric | optional kilograms |
| notes | text | optional |
| created_at | timestamptz | row creation time; not the countdown source |

No 30-day insert block. Direct client `INSERT` on `progress_photos` is denied. A photo becomes a saved record only through `finalize-progress-photo`.

Upload and finalisation sequence:

1. The signed-in owner uploads the image to `gym-progress` under that owner’s prefix.
2. After storage reports success, the client calls `finalize-progress-photo` with the object path, `captured_at`, and optional weight and notes. The client does not insert `progress_photos` and does not send `uploaded_at`.
3. The function authenticates the owner session and requires an allowlisted owner profile.
4. The function verifies that the object exists in `gym-progress` at that path and belongs to the calling owner.
5. Only after that verification succeeds does the function insert the `progress_photos` row and set `uploaded_at` to the server time of that successful insert.
6. `get_progress_photo_countdown()` then reads the latest successful `uploaded_at`.

The countdown resets only after both of these have succeeded: the object exists in `gym-progress`, and the metadata row has been created with `uploaded_at`.

| Failure | Metadata row | Countdown |
|---|---|---|
| Storage upload fails | none created | unchanged |
| Storage succeeds, finalisation is never called | none created | unchanged |
| Finalisation is called, object is missing or not owned by the caller | none created | unchanged |
| Finalisation verification or insert fails | none created | unchanged |
| Finalisation succeeds | created with server `uploaded_at` | resets from that `uploaded_at` |

A leftover object from a failed finalisation may remain in `gym-progress`. It is not a saved photo record. The owner may delete that orphan object. Its presence does not reset the countdown, because the countdown reads `progress_photos.uploaded_at` only.

`uploaded_at`, `storage_path`, and `user_id` stay immutable after insert. Display order is `captured_at`, then `uploaded_at` as a tie-breaker. The next target is the latest successful `uploaded_at` plus 30 days in the profile timezone. Public read access remains for successfully saved photo records and their `gym-progress` objects.

### monthly_reports

Logical monthly report. One row per owner per calendar month.

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| report_month | date | first day of the month |
| status | text | `awaiting_review`, `published`, or `unpublished` |
| current_version_id | uuid | FK to the version under review or currently published |
| published_version_id | uuid | nullable; last version that was published |
| published_at | timestamptz | nullable |
| created_at, updated_at | timestamptz | |

Unique `(user_id, report_month)`. Unique `(id, user_id)` so report versions can reference a report owned by the same user. Title and description are not stored on the logical report. Public metadata comes only from the published version.

### monthly_report_versions

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| report_id | uuid | composite FK with `user_id`, `ON DELETE RESTRICT` |
| user_id | uuid FK | also part of the composite FK to the parent report |
| version_number | integer | starts at 1, unique per report |
| staging_storage_path | text | unique private PDF path |
| public_storage_path | text | null unless this version currently has a public copy |
| generated_title | text | default from the generator |
| generated_description | text | default from the generator |
| reviewed_title | text | owner-edited title for this version |
| reviewed_description | text | owner-edited description for this version |
| file_size_bytes | bigint | nullable |
| uploaded_at | timestamptz | |
| created_at | timestamptz | |

`(report_id, user_id)` references `monthly_reports (id, user_id)`. A report version must belong to the same owner as its parent report.

`reviewed_title` and `reviewed_description` start equal to the generated values. Historical versions and their private PDFs are kept. Public access uses only the currently published version’s reviewed metadata and current public path.

## Constraints and indexes

- UUID primary keys.
- Owner foreign keys reference `profiles.id`.
- `activity_presets`, `habits`, and `monthly_reports` have unique `(id, user_id)`.
- `activities (preset_id, user_id)` references `activity_presets (id, user_id)` with `MATCH SIMPLE`.
- `habit_logs (habit_id, user_id)` references `habits (id, user_id)` with `ON DELETE RESTRICT`.
- `monthly_report_versions (report_id, user_id)` references `monthly_reports (id, user_id)` with `ON DELETE RESTRICT`.
- Checks enforce workstream, habit status, report status, positive durations, timestamp order, the floor-minute duration rule, milestone boolean, and `social_links` structure.
- Unique keys: sleep date, workout date, gym date, habit log, report month, report version number, public profile owner, profile email.
- Indexes: `(user_id, activity_date)`, `(user_id, sleep_date)`, `(user_id, attendance_date)`, `(user_id, captured_at desc)`, `(user_id, uploaded_at desc)`, `(user_id, report_month)`, `(report_id, version_number)`, and a partial index for published reports.
- `updated_at` is maintained by trigger.
- Raw list queries use pagination with a page size at or below 1000. A full year of raw rows is never fetched by raising `api.max_rows`.

## Duration precision

When both timestamps exist:

1. Compute elapsed seconds as `ended_at - started_at`.
2. Set `duration_minutes = floor(elapsed_seconds / 60)`.
3. Reject the record if that result is less than 1.

Seconds are truncated, not rounded. `90` seconds becomes `1` minute. `59` seconds is rejected. The database constraint and the application validator use this same floor rule.

## Database-row access versus storage-object access

| Resource | Public database row | Public storage object |
|---|---|---|
| Journey records | yes, immediately after save | not applicable |
| Progress-photo metadata | yes, only successfully saved rows created by `finalize-progress-photo` | yes, objects that belong to a saved photo row |
| Published report | yes, only through `v_published_reports`: report month, published version’s reviewed title, reviewed description, public PDF path, and publication date | yes, only that version’s current object in `monthly-reports-public` |
| Awaiting-review or unpublished report | no | no |
| Historical report versions | no | no public object |
| Staging PDF | no | no |
| Public profile | only when `is_published = true` | not applicable |
| Profile email, allowlist, presets | no | not applicable |

A public row does not make a file public. A public file does not make unpublished report metadata public.

## RLS and access matrix

| Table | Owner | Public visitor |
|---|---|---|
| owner_allowlist | no client access | no access |
| profiles | select and update own row | no access |
| public_profile | select, insert, update own row | select only if `is_published = true` |
| activity_presets | full access to own rows | no access |
| activities | full access to own rows | select |
| sleep_logs | full access to own rows | select |
| morning_workouts | full access to own rows | select |
| habits | full access to own rows | select |
| habit_logs | full access to own rows | select |
| gym_attendance | full access to own rows | select |
| progress_photos | select, update, and delete own rows; no client insert | select successfully saved rows |
| monthly_reports | select own rows | select only `status = 'published'` |
| monthly_report_versions | select own rows | select only the currently published version, and only the public columns listed below |
| v_published_reports | select | select |

Owner policies require `auth.uid() = user_id` and an allowlisted profile. Visitors use the anon role and receive no write policies. Report status changes and PDF copies go through Edge Functions. Photo metadata inserts go through `finalize-progress-photo`. Owner updates on `progress_photos` cannot change `uploaded_at`, `storage_path`, or `user_id`.

## Published report public read access

Public report pages read published metadata only through `v_published_reports`. Direct public access to unpublished and historical report versions stays denied.

`v_published_reports` returns only these columns:

| Column | Source |
|---|---|
| `report_month` | published `monthly_reports.report_month` |
| `reviewed_title` | published version’s `reviewed_title` |
| `reviewed_description` | published version’s `reviewed_description` |
| `public_storage_path` | published version’s current `public_storage_path` |
| `published_at` | published `monthly_reports.published_at` |

The view joins a logical report to `published_version_id` and returns a row only when `monthly_reports.status = 'published'` and that version’s `public_storage_path` is present. Pending versions, historical versions, staging paths, generated metadata, and unpublished reports are outside this projection.

`v_published_reports` is created with `security_invoker = true` and `security_barrier = true`.

- `security_invoker = true` makes PostgreSQL apply the caller’s table privileges and RLS policies on `monthly_reports` and `monthly_report_versions`. The view owner’s rights are not used.
- `security_barrier = true` keeps the view’s published-only filters in front of caller-supplied predicates.
- The view is owned by a role that does not bypass RLS.
- No `SECURITY DEFINER` view or function is used for this public read path.
- Public pages query `v_published_reports`. They do not query `monthly_report_versions` directly.

Because the view runs as the caller, `anon` also needs the minimum underlying read privileges required by that view. Those privileges still pass through RLS.

Public column grants on `monthly_report_versions` are limited to `id`, `report_id`, `reviewed_title`, `reviewed_description`, and `public_storage_path`. Staging paths, generated titles and descriptions, version numbers, and file sizes stay unavailable to `anon`.

A public select on `monthly_report_versions` succeeds only for the currently published version of a report whose status is `published`. These rows remain invisible to `anon`:

- versions of an `awaiting_review` report
- versions of an `unpublished` report
- historical versions of a published report
- any version that is not `published_version_id`

If a report is unpublished, `status` is no longer `published`, the public object is deleted, and `v_published_reports` returns no row for that month.

## Storage buckets and policies

| Bucket | Visibility | Write | Read |
|---|---|---|---|
| `gym-progress` | public | owner, own prefix | anyone, for objects that belong to a saved photo row |
| `monthly-reports-staging` | private | Edge Functions with the service role | owner through a short-lived signed URL |
| `monthly-reports-public` | public | Edge Functions with the service role | anyone, only for the currently published version |

Each report version uses unique storage paths:

| Object | Path pattern |
|---|---|
| Staging PDF | `{user_id}/{report_id}/{version_id}/staging.pdf` |
| Public PDF | `{user_id}/{report_id}/{version_id}/public-{publish_id}.pdf` |

`publish_id` is unique for each publish or republish. A new publish writes a new object and never overwrites a previously published PDF.

Public report objects use `Cache-Control: public, max-age=60` and are not marked immutable. Unpublish deletes the current public object and clears that version’s `public_storage_path`. After deletion, the origin no longer serves that object. A CDN or browser may still return a cached copy until the 60-second max-age expires.

## Report version lifecycle

1. Generation creates the logical report if needed and inserts a new version with generator defaults for `generated_title`, `generated_description`, `reviewed_title`, and `reviewed_description`.
2. The PDF is stored only at that version’s unique staging path. Status becomes `awaiting_review`. Nothing is published automatically.
3. If the logical report is `awaiting_review`, regeneration inserts a new version with its own metadata and files, points `current_version_id` at it, and leaves earlier versions, including any previously published version, intact.
4. If the logical report is `published`, generation stops and does not change the published version, public object, or metadata.
5. During `awaiting_review`, the owner can edit the current version’s reviewed title and description and preview that version’s staging PDF through a signed URL.
6. Publish writes a new unique public object for the current version, sets that version’s `public_storage_path`, sets `published_version_id`, `published_at`, and `status = 'published'`.
7. Unpublish deletes the current public object, clears the public path, and sets `status = 'unpublished'`. The private version remains.
8. Republish of an unpublished report, with no new generation, writes a new unique public object from the previously published version’s staging PDF and restores published status. The previously published version’s reviewed metadata stays unchanged.
9. A previously published report that was later unpublished is regenerated only by an explicit owner revision action. That action creates a new `awaiting_review` version and does not alter preserved historical versions.
10. The public site shows only the currently published version’s reviewed metadata and current public PDF, read through `v_published_reports`.

## Analytics views and RPCs

All calendar functions use `profiles.timezone`. They run with the caller’s rights so RLS still applies. Summaries are aggregates. They do not return a full year of raw rows.

- Sleep averages use only complete timestamp pairs.
- Habit consistency is `completed / (completed + not_completed)`. Missing logs are excluded.
- Gym counts use `attended = true` only.
- Career totals union timestamped Career intervals, then add Career duration-only minutes.
- Startup totals union timestamped Startup intervals, then add Startup duration-only minutes.
- Combined totals union all timestamped Career and Startup intervals together, then add Career duration-only minutes and Startup duration-only minutes. Combined timestamped time is not Career total plus Startup total.
- Duration-only records cannot be overlap-deduplicated. They are added in full to their workstream total and in full to the combined total. They are not subtracted from the timestamped union.
- Daily summaries split timestamped intervals at profile-timezone midnight. Duration-only records stay on their stored `activity_date`.
- Yearly sleep is the weighted average of valid nights.
- Milestones are activities with `is_milestone = true`.
- Missing data is returned as not recorded, never as zero.
- The progress-photo countdown uses the latest successful `uploaded_at`.

| Function | Purpose |
|---|---|
| `get_daily_summary(target_date)` | one day of journey data, with midnight-split intervals |
| `get_weekly_summary(week_start)` | Monday–Sunday summary |
| `get_monthly_summary(year, month)` | month aggregates and marked milestones |
| `get_yearly_summary(year)` | monthly rollups and weighted sleep |
| `get_progress_overview(period)` | 7 days, 30 days, 90 days, or current year |
| `get_progress_photo_countdown()` | latest successful `uploaded_at` and next 30-day target |
| `check_activity_overlap(...)` | conflicting timestamped activities before save |
| `list_journey_records(kind, start_date, end_date, cursor, limit)` | paginated raw records, `limit` at most 1000 |

Supporting views: `v_sleep_complete`, `v_activity_effective_minutes`, `v_milestone_activities`, and `v_published_reports`. `v_published_reports` uses `security_invoker = true` and `security_barrier = true`, and returns only report month, reviewed title, reviewed description, public PDF path, and publication date.

## Authentication and owner allowlist

Allowlist rejection and profile provisioning are separate. A profile is never inserted before the `auth.users` row exists.

1. Before account creation, a server-side Before User Created check compares the Google email with `OWNER_GOOGLE_EMAIL`. If the placeholder is unset, or the email is not the allowlisted owner, account creation is rejected. This step does not insert `profiles`.
2. After successful authentication, and only after `auth.users` exists, provisioning creates the owner `profiles` row when the authenticated email matches the allowlist.
3. RLS independently requires `auth.uid()` to match the row owner and an existing owner profile. A session without that profile cannot write.

Additional rules:

- Google OAuth is the only owner sign-in method.
- The configured value is the placeholder `OWNER_GOOGLE_EMAIL`. No email is assumed.
- A non-allowlisted Google account does not receive an owner profile or owner write access.
- If a non-allowlisted Auth user already exists, access remains denied and the Auth user is not deleted automatically. Deletion will be revisited after the OAuth flow is tested.
- Until `OWNER_GOOGLE_EMAIL` is configured, owner access stays closed.
- The website never signs visitors in.
- Clients use only the anon key plus, on mobile, the owner session.

## Edge Function responsibilities

| Function | Caller | Responsibility |
|---|---|---|
| `reject-unauthorized-signup` | Before User Created hook | Reject non-allowlisted or unconfigured owner emails before `auth.users` is created. Do not insert a profile. |
| `provision-owner-profile` | after successful authentication | Create the owner profile only after `auth.users` exists and the email matches the allowlist. |
| `save-activity` | owner | Validate the floor-minute duration rule, detect overlap, require confirmation, store snapshots |
| `finalize-progress-photo` | owner | Verify the `gym-progress` object exists and belongs to the owner, then insert `progress_photos` and set `uploaded_at`. Do not create a row if verification fails. |
| `generate-monthly-report` | future scheduler or privileged caller | Create a pending version when the month is not published. Require a server secret. Do not publish. |
| `revise-monthly-report` | owner | Explicitly regenerate an unpublished, previously published report as a new review version |
| `update-report-review` | owner | Edit the current awaiting-review version’s reviewed title and description |
| `publish-monthly-report` | owner | Write a new unique public PDF object and mark the current version published |
| `unpublish-monthly-report` | owner | Delete the current public PDF and mark unpublished |
| `republish-monthly-report` | owner | Write a new unique public PDF from the previously published version’s staging copy |

`generate-monthly-report` is designed so a later scheduler can call it securely. No scheduler is selected or implemented.

## Environment variables

| Name | Location |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | mobile |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | mobile |
| `NEXT_PUBLIC_SUPABASE_URL` | website |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | website |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions and future reporting host only |
| `OWNER_GOOGLE_EMAIL` | server-side allowlist configuration; placeholder until auth setup |
| `REPORT_GENERATION_SECRET` | future scheduler invocation of report generation |
| Google client ID and secret | Supabase Auth configuration |

The service role key and generation secret must not appear in `EXPO_PUBLIC_*` or `NEXT_PUBLIC_*`. Redirect URLs for Expo and the website will be added during auth configuration.

## Migration sequence

1. Types, triggers, and `owner_allowlist`
2. `profiles` and the split allowlist rejection and profile-provisioning hooks
3. `public_profile`
4. `activity_presets` with `(id, user_id)`, then `activities` with the composite preset foreign key and `is_milestone`
5. `sleep_logs` and `morning_workouts`
6. `habits` with `(id, user_id)`, seed data, and `habit_logs` with the composite habit foreign key
7. `gym_attendance` and `progress_photos`, including `uploaded_at` and no client insert
8. `monthly_reports` with `(id, user_id)`, then `monthly_report_versions` with the composite report-owner foreign key, version-specific metadata, and unique storage paths
9. RLS policies, including published-version column grants
10. Storage buckets and storage policies
11. Analytics views and RPCs, including `v_published_reports` with `security_invoker` and `security_barrier`
12. Edge Functions, including `finalize-progress-photo`

## Technical corrections applied

1. The progress-photo countdown uses `uploaded_at`, and only after both object storage and metadata creation succeed. `captured_at` is display chronology only.
2. Activities and habit logs use composite foreign keys so they can reference only presets or habits owned by the same user.
3. Preset deletion nulls `preset_id` before the preset row is removed.
4. Unauthorized Google accounts are rejected before Auth user creation when possible. Owner profile creation happens only after `auth.users` exists. RLS remains an independent check.
5. Generated and reviewed report titles and descriptions live on each version. Public metadata comes only from the currently published version.
6. Pending-report regeneration creates a new version and cannot change a previously published version’s metadata or files.
7. Career and Startup totals union their own timestamped intervals. Combined totals union intervals across both workstreams. Duration-only minutes are added in full and are not deduplicated.
8. Daily analytics split timestamped intervals at profile-timezone midnight.
9. Timestamp duration uses `floor(seconds / 60)` and rejects results below 1 minute, in both database and application rules.
10. Public report PDFs use unique version-specific paths, are never overwritten, use a 60-second public cache, and become unavailable at the origin after unpublish, subject to that cache window.
11. Direct client insert on `progress_photos` is denied. `finalize-progress-photo` verifies the `gym-progress` object before creating metadata and setting `uploaded_at`. A failed upload or missing object never resets the countdown.
12. Public report metadata is read only through `v_published_reports`, a `security_invoker` and `security_barrier` view that exposes report month, reviewed title, reviewed description, public PDF path, and publication date. Unpublished and historical versions remain denied. The view does not bypass RLS.
13. `monthly_reports` has unique `(id, user_id)`. `monthly_report_versions (report_id, user_id)` references that key so a version belongs to the same owner as its parent report.

## Remaining deferred decisions

1. The actual value of `OWNER_GOOGLE_EMAIL`, deferred until authentication configuration.
2. The scheduling host that will call `generate-monthly-report`.
3. Whether non-allowlisted Supabase Auth users should later be deleted, after OAuth testing.
4. Expo and website OAuth redirect URLs, deferred until authentication configuration.

No migration should be written until this proposal is approved.
