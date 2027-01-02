Life OS — Technical Specification
Version: 1.0
Status: Initial architecture specification; backend design pending approval
Last updated: December 2026
1. System Architecture
Life OS consists of three applications sharing one backend.
Components
React Native mobile application.
Next.js public website.
Monthly reporting agent.
Backend
Supabase provides:
PostgreSQL database.
Authentication.
Storage.
Row Level Security.
Database views and RPC functions.
Edge Functions.
Supabase is the single source of truth.
High-Level Architecture
                 LIFE OS ECOSYSTEM
 
        ┌───────────────────────────┐
        │      Mobile Application  │
        │    React Native + Expo    │
        └─────────────┬─────────────┘
                      │
                      ▼
        ┌───────────────────────────┐
        │          SUPABASE         │
        │                           │
        │ PostgreSQL                │
        │ Authentication            │
        │ Storage                   │
        │ RLS                       │
        │ Views / RPC               │
        │ Edge Functions            │
        └─────────────┬─────────────┘
                      │
             ┌────────┴────────┐
             ▼                 ▼
     ┌──────────────┐   ┌───────────────┐
     │ Public       │   │ Monthly       │
     │ Website      │   │ Reporting     │
     │ Next.js      │   │ Agent         │
     └──────────────┘   └───────────────┘
2. Technology Stack
LayerTechnologyMobileReact NativeMobile frameworkExpo SDK 58Mobile languageTypeScriptNavigationExpo RouterWebsiteNext.jsWebsite languageTypeScriptStylingTailwind CSSBackendSupabaseDatabasePostgreSQLAuthenticationSupabase AuthStorageSupabase StorageServer-side operationsSupabase Edge FunctionsHostingVercelPackage managernpm workspacesVersion controlGitHubIDECursor
Use compatible versions and avoid unnecessary dependency upgrades.
3. Repository Structure
lifeOS/
│
├── apps/
│   ├── mobile/
│   │   ├── src/
│   │   │   └── app/
│   │   ├── assets/
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── website/
│
├── packages/
│   ├── shared-types/
│   ├── shared-utils/
│   └── shared-validation/
│
├── supabase/
│   ├── migrations/
│   └── functions/
│
├── docs/
│   ├── PRD.md
│   ├── TECHNICAL_SPEC.md
│   └── DEVELOPMENT_LOG.md
│
├── AGENTS.md
├── README.md
├── package.json
├── package-lock.json
└── .gitignore
4. Mobile Application Architecture
Framework
React Native with Expo.
Navigation
Use Expo Router with a modular route structure.
Application Modules
Dashboard.
Sleep.
Morning routine.
Secondary Workout.
Upskill everyday, currently hidden.
Journey.
Activities.
Gym.
Monthly reports.
Settings.
Component Architecture
Organise the application into:
Screens and routes.
Reusable UI components.
Feature-specific components.
Hooks.
Services.
Data models.
Validation.
Theme and design tokens.
Keep database access separate from presentation components.
State Management
Use local component state for simple UI interactions.
Introduce a shared state-management solution only when application complexity justifies it.
Supabase remains the persistent source of truth.
5. Website Architecture
Framework
Next.js with TypeScript.
Pages
/
├── /journey
│   ├── Daily
│   ├── Weekly
│   ├── Monthly
│   └── Yearly
│
├── /timeline
└── /reports
    └── /reports/[year-month]
Website Responsibilities
Publicly retrieve approved journey data.
Display historical records.
Display analytics.
Display progress photos.
Display published reports.
The website must not provide record-creation or editing functionality.
Use server-side data retrieval where appropriate.
Keep public data access separate from privileged server operations.
6. Database Architecture
Status: Proposed entities; final schema pending backend architecture audit.
The following entities are expected.
6.1 profiles
Stores owner profile information.
Proposed fields:
id
name
email
avatar_url
timezone
created_at
updated_at
6.2 public_profile
Stores public-facing information.
Proposed fields:
id
headline
introduction
current_focus
social_links
is_published
updated_at
6.3 activity_presets
Preset tables remain in the database for historical records.
The mobile app no longer uses preset selection.
6.4 activities
Stores individual Career and Startup activity records.
Proposed fields:
id
user_id
preset_id
workstream
preset_name_snapshot
title
description
notes
activity_date
duration_minutes
started_at
ended_at
created_at
updated_at
Workstream values:
career
startup
Duration may be entered directly or derived from start/end timestamps.
Historical activities must remain intact when presets are edited or deleted.
6.4.1 startup_sessions
Fields:
id
user_id
session_date
started_at
ended_at
created_at
updated_at
More than one startup session may exist on the same date.
Only one open startup session may exist at a time.
Startup time starts only when the owner taps Start startup.
The owner can delete a startup session that belongs to the current day.
When a date has completed startup sessions, startup hours use those session durations.
Otherwise startup hours continue to use historical startup activity minutes.
6.5 sleep_logs
Proposed fields:
id
user_id
sleep_date
bedtime_at
phone_off
wake_at
created_at
updated_at
Sleep duration is calculated from timestamps rather than stored independently.
Saving a bedtime check-in writes `phone_off` as true.
`bedtime_at` is required. Wake-up is stored only on a sleep record that already has a bedtime.
More than one sleep record may share the same `sleep_date` when separate sleep periods begin on that date.
Stored `sleep_date` remains the date on which sleep began.
Website daily and average sleep attribute each complete session to the local wake-up date and keep the full continuous duration.

6.5.1 breaks
Fields:
id
user_id
break_date
started_at
ended_at
reason
created_at
updated_at
Break duration is calculated from `started_at` and `ended_at`.
`reason` is optional.
Only one open break may exist at a time.
6.5.2 morning_routines
Fields:
id
user_id
routine_date
started_at
ended_at
tasks_done
tasks_total
created_at
updated_at
One morning routine may exist per owner date.
The routine starts when wake-up is recorded.
6.5.3 morning_routine_tasks
Fields:
id
routine_id
user_id
title
sort_order
completed
completed_at
created_at
updated_at
Checklist titles stay on the owner app. Public daily summaries expose only duration and task counts.
The tea checklist title is Drink warm tea.
On Saturday the mobile dashboard shows a highlighted attend mass at 6pm section above Sleep.
The Gym card stays visible on Saturday.
The All pill still shows every other Saturday card.
6.6 morning_workouts
Proposed fields:
id
user_id
activity_date
completed
activity_description
created_at
updated_at
The card title is Secondary Workout.
More than one secondary workout may share the same `activity_date`.
A saved row means the workout was done.
A date with no rows is missed.
6.6.1 upskill_sessions
The table remains in the schema from earlier work.
The app no longer writes start or end times for upskill.
6.6.2 upskill_days
Fields:
id
user_id
task_date
tasks_done
tasks_total
created_at
updated_at
One upskill day may exist per owner date.
6.6.3 upskill_tasks
The table remains in the schema from earlier work.
The app no longer writes checklist tasks.
6.6.3a upskill_logs
Fields:
id
user_id
log_date
description
created_at
updated_at
More than one log may share the same `log_date`.
A description is required.
Public daily summaries expose the logged descriptions.
The Upskill card is currently hidden in the app and on the public website.
6.6.4 mental_evolution_days and mental_evolution_tasks
Owner-only daily checklist tables.
Public website roles have no read access.
Each owner date stores that day's task titles and completion state.

6.6.5 journey_videos
Fields:
id
user_id
youtube_url
video_id
title
thumbnail_url
source
storage_path
body
created_at
updated_at
`source` is `youtube`, `substack`, `image`, or `note`.
`youtube_url` stores the public link for YouTube and Substack, and the public image URL for uploads.
`storage_path` is set for uploaded images.
`body` stores the note text when `source` is `note`.
`created_at` is used only to order the public timeline.
The public Timeline page shows title and a small thumbnail for links and images.
Notes show the note text, with Show more when the content is long.
Uploaded images are stored in the public `timeline-images` bucket.
6.6.6 card_todos
Owner-only daily todos for each dashboard card.
Public website roles have no read access.
Fields:
id
user_id
card_id
todo_date
title
completed
completed_at
created_at
updated_at
`card_id` is one of mass, sleep, routine, startup, workout, upskill, career, journey, break, gym, or mental.
6.6.7 side_quests
Owner-managed side quests for the mobile dashboard.
Public website roles can read completed quests only.
Pending quests stay private to the owner.
Fields:
id
user_id
title
due_date
completed
completed_at
created_at
updated_at
`due_date` is the date the quest should be done.
A completed quest is attributed to the local date of `completed_at`.
My Journey daily view lists the titles completed on that date.
6.7 habits
Proposed fields:
id
user_id
name
is_active
created_at
updated_at
6.8 habit_logs
Proposed fields:
id
user_id
habit_id
activity_date
status
created_at
updated_at
Status values:
completed
not_completed
An absent record represents not recorded.
6.9 gym_attendance
Proposed fields:
id
user_id
attendance_date
attended
duration_minutes
notes
created_at
updated_at
6.10 progress_photos
Proposed fields:
id
user_id
storage_path
captured_at
weight_kg
notes
created_at
6.11 monthly_reports
Proposed fields:
id
user_id
report_month
storage_path
title
description
status
file_size_bytes
uploaded_at
published_at
created_at
updated_at
Report status values:
awaiting_review
published
unpublished
Final types, constraints, indexes, foreign keys and policies will be defined in the approved migration design.
7. Date and Time Handling
Store timestamps in UTC.
Use the owner's configured timezone for display and date grouping.
Store activity dates as DATE values.
A sleep record belongs to the date on which sleep began.
Weekly reporting uses Monday through Sunday.
Monthly and yearly reporting uses calendar periods.
Support historical corrections.
Avoid relying on the device's current timezone without considering the stored profile timezone.
8. Database Relationships
Expected relationships:
One owner profile to multiple activities.
One owner profile to multiple sleep logs.
One owner profile to multiple workout records.
One owner profile to multiple habits.
One habit to multiple habit logs.
One owner profile to multiple gym attendance records.
One owner profile to multiple progress photos.
One owner profile to multiple monthly reports.
One activity preset to multiple historical activities.
Deleting an activity preset must not delete its historical activity records.
9. Security Architecture
Authentication
Supabase Auth with Google OAuth.
Only the owner authenticates through the mobile application.
The public website requires no visitor authentication.
Row Level Security
Expected policy model:
ResourceOwnerPublicPersonal recordsRead/writeRead-onlyPublic profileRead/writeRead-only when publishedProgress photosManageReadUnpublished reportsManageNo accessPublished reportsManageRead
Final RLS policies must be reviewed before migration deployment.
Credentials
Public frontend applications may use the Supabase publishable/anon key with appropriate RLS.
Service-role credentials must only be used in secure server-side environments.
Never expose service-role keys in:
Mobile application bundles.
Public website bundles.
GitHub repositories.
Client-side environment variables.
10. Storage Architecture
Timeline Images
Bucket:
timeline-images
Requirements:
Public image viewing.
Authenticated owner-only upload and management.
Store the public URL and storage path on `journey_videos`.
Gym Progress Photos
Proposed bucket:
gym-progress
Requirements:
Public image viewing.
Authenticated owner-only upload and management.
Store metadata in PostgreSQL.
Use storage paths rather than embedding binary images in database records.
Monthly Reports
Proposed buckets:
monthly-reports-staging
monthly-reports-public
Staging:
Private.
Used for reports awaiting approval.
Public:
Contains published reports only.
On approval, copy the approved report to public storage and update publication metadata.
Unpublishing a report must remove or disable its public copy while preserving the original report in private storage.
11. Analytics Architecture
Analytics should primarily be calculated through PostgreSQL views and RPC functions.
Proposed functions:
get_daily_summary(date)
get_weekly_summary(start_date)
get_monthly_summary(year, month)
get_yearly_summary(year)
These are proposed interfaces, not yet implemented database functions.
Sleep
Only complete bedtime and wake-up pairs count towards sleep averages.
Activities
Calculate Career and Startup hours from activity durations.
Do not silently double-count overlapping time.
Gym
Count records where attendance is true.
Habits
Calculate:
Completed / (Completed + Not completed) × 100
Exclude missing records from the denominator.
Yearly Sleep
Use a weighted average of valid sleep records rather than averaging monthly averages.
12. Reporting Agent Architecture
The reporting agent runs on the last calendar day of every month.
Workflow:
Authenticate securely with Supabase.
Retrieve monthly records.
Validate data completeness.
Calculate metrics and trends.
Generate PDF.
Upload PDF to private staging.
Create monthly report metadata.
Set status to awaiting_review.
Notify or expose the pending report to the owner.
Wait for owner approval.
Publish approved report.
Update status and publication timestamp.
The agent must not publish reports automatically.
The final orchestration platform and scheduling implementation remain to be selected.
13. Deployment Architecture
GitHub
Single repository for the monorepo.
Use version control for:
Mobile application.
Website.
Shared packages.
Supabase migrations and functions.
Documentation.
Vercel
Host the Next.js website.
Connect GitHub for automatic deployment.
Mobile
Use Expo development and build tooling.
The mobile application is built and distributed separately from Vercel.
Environments
Maintain separate development and production configuration.
Do not commit environment secrets.
14. Testing Strategy
Mobile
TypeScript checks.
Linting.
Component testing.
Feature testing.
Authentication testing.
Device testing.
Website
TypeScript checks.
Linting.
Production build.
Public-access testing.
Responsive testing.
Backend
Migration testing.
RLS policy testing.
CRUD testing.
Analytics validation.
Storage permission testing.
Integration
Mobile record creation reflected on website.
Historical corrections reflected in analytics.
Progress photo upload and public display.
Monthly report generation and approval.
Unpublished reports inaccessible publicly.
15. Current Implementation Status
The initial project foundation was established through Cursor.
The repository has been inspected and a foundation implementation task was issued.
The following represent the intended foundation, subject to repository verification:
Expo SDK 58 mobile application.
Next.js website foundation.
npm workspaces.
Shared TypeScript packages.
Supabase configuration structure.
Documentation structure.
The following are not yet approved as implemented:
Final database schema.
Authentication integration.
RLS policies.
Storage policies.
Database views and RPC functions.
Product modules.
Reporting automation.


16. Next Development Phase
Complete the backend architecture audit.
The audit must define and reconcile:
Database schema.
Entity relationships.
Constraints and indexes.
Public data access.
Storage policies.
Analytics views and RPC functions.
Edge Function responsibilities.
Reporting-agent access.
No backend migration should be treated as production-ready until the architecture has been reviewed and approved.
End of Technical Specification