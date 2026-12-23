Life OS — Master Agent Instructions
1. Project Identity
Project: Life OS
Purpose: A personal operating system for recording, tracking, analysing and publicly documenting daily activities and long-term progress.
Life OS consists of three connected systems:

Mobile application — primary interface for recording and managing personal data.

Public website — displays the owner's journey, activities and progress.

Monthly reporting agent — analyses records and generates monthly PDF reports for owner approval.

Supabase is the single source of truth for all application data.
2. Technology Stack
ComponentTechnologyMobile applicationReact Native + ExpoMobile languageTypeScriptPublic websiteNext.js + ReactWebsite languageTypeScriptBackendSupabaseDatabasePostgreSQLAuthenticationSupabase AuthStorageSupabase StorageServer-side operationsSupabase Edge FunctionsHostingVercelVersion controlGitHubDevelopment environmentCursorPackage managernpm workspaces
Use compatible, stable dependency versions. Do not upgrade dependencies unnecessarily.
3. Repository Structure
Maintain the following monorepo architecture:
lifeOS/
├── apps/
│   ├── mobile/
│   └── website/
├── packages/
│   ├── shared-types/
│   ├── shared-utils/
│   └── shared-validation/
├── supabase/
│   ├── migrations/
│   └── functions/
├── docs/
│   ├── PRD.md
│   ├── TECHNICAL_SPEC.md
│   └── DEVELOPMENT_LOG.md
├── AGENTS.md
├── README.md
├── package.json
├── package-lock.json
└── .gitignore
Do not create nested Git repositories.
4. Product Architecture
4.1 Mobile Application
The mobile app is the primary data-entry interface.
Main dashboard sections:

Sleep.

Breaks.

Morning workout.

Startup activities.

Career development.

Daily habits.

Gym progress.

4.2 Public Website
The website is completely public.
Visitors must not need to sign in.
It displays:
Daily activity history.
Sleep history.
Career and Startup activities.
Gym attendance and progress photos.
Habit tracking.
Weekly, monthly and yearly analytics.
Published monthly PDF reports.
4.3 Reporting Agent
A monthly reporting agent:
Runs on the last calendar day of each month.
Retrieves relevant Supabase records.
Calculates statistics and trends.
Generates a PDF.
Uploads it to private staging storage.
Makes it available for owner review.
Publishes it only after manual owner approval.
No automatic public publishing.
5. Product Modules
Sleep Tracking
Bedtime and wake-up are independent timestamp check-ins.
Each check-in records the current time when the button is tapped.
Saving a bedtime check-in records the phone as switched off.
Sleep duration is calculated automatically when both timestamps exist.
Attribute a sleep record to the date on which the sleep period began.
Missing timestamps must not be interpreted as zero sleep.
Morning Workout
Track completed, not completed or not recorded.
Allow an optional activity description.
Keep morning workouts separate from gym attendance.
Career and Startup Activities
Use one reusable activity system for both workstreams.
Each activity supports:
Career or Startup classification.
Preset selection.
Activity title.
Description.
Date.
Duration or start/end timestamps.
Optional notes.
Historical editing.
Multiple activities can be recorded on the same day.
Detect overlapping activity times and do not silently double-count time.
Presets must support creation, editing, deactivation/reactivation and deletion.
Deleting a preset must not delete historical activities. Preserve the historical preset name and activity title.
Habits
Initial habits:
Klimless.
No smoking.
No social media scrolling.
Gym.
Statuses:
Completed.
Not completed.
Not recorded.
Absence of a record means not recorded, not failure.
Gym Progress
Record daily gym attendance.
Upload a progress photo only after 30 days have passed since the last successful upload.
Store photo date, optional weight and notes.
Display photos chronologically.
Countdown is based on the last successful progress photo upload, not gym attendance.
Monthly Reports
Statuses:
awaiting_review
published
unpublished
Only published reports are accessible publicly.
Unpublished reports must remain private.
6. Public Website Requirements
Home
Include:
Introduction and personal journey.
Current focus.
Life dimensions.
Progress overview.
Gym progress gallery.
Latest monthly report.
Recent reports.
My Journey
Provide four viewing modes:
Daily.
Weekly.
Monthly.
Yearly.
Visitors should be able to navigate through the journey from year to month to week to day.
Monthly Reports
Published reports archive.
Individual PDF viewing pages.
Download functionality.
Previous and next report navigation.
The public website is read-only.
7. Design System
Use a consistent visual language across mobile and website.
Dark mode.
Near-black backgrounds.
Deep purple, violet and lavender accents.
White primary text.
Muted grey/lavender secondary text.
Rounded cards.
Subtle borders.
Generous spacing.
Accessible typography.
Responsive website layouts.
Avoid unnecessary visual complexity.
8. Backend and Security Principles
Supabase PostgreSQL is the single source of truth.
Use UUID primary keys and proper foreign key relationships.
Use Row Level Security.
Authenticated owner has write access.
Public website receives read-only access to approved public data.
Use private staging for unpublished reports.
Use server-side functions for privileged operations.
Never expose service-role keys in frontend or mobile code.
Never commit secrets to GitHub.
The detailed database schema, RLS policies, views, RPC functions and Edge Function contracts must be defined and approved before implementation.
9. Development Principles
Product-first development.
TypeScript throughout.
Reusable components.
Modular architecture.
Clear separation of concerns.
Strong validation and error handling.
Minimal unnecessary dependencies.
Keep documentation updated.
Preserve working functionality.
Avoid unnecessary infrastructure.
Do not silently change approved product requirements.
When a requirement or architectural decision is ambiguous, explain the ambiguity and request clarification before making a consequential decision.
10. Cursor Development Workflow
For each major development phase:

Read this file and relevant documentation.

Inspect the existing repository.

Identify affected files and dependencies.

Propose an implementation plan.

Implement the agreed scope.

Run relevant tests and checks.

Resolve errors.

Report changes and outstanding issues.

Update documentation.

Cursor may implement multiple related tasks in a coordinated phase. Do not unnecessarily fragment straightforward work into individual file-level tasks.
Do not implement unrelated features in the same task.
11. Definition of Done
A phase is complete when:
Implementation matches approved requirements.
Relevant code compiles.
Relevant tests pass.
No known blocking errors remain.
Security requirements are respected.
Documentation is updated.
Changes are reviewed before being committed.
Do not commit or push changes without owner approval.
12. Current Development Status
The project foundation phase has been completed through Cursor.
The repository is intended to contain:
Expo mobile application.
Next.js website foundation.
Shared TypeScript packages.
Supabase project structure.
Development documentation.
npm workspace configuration.
Product modules, database schema, authentication, RLS policies, analytics and reporting automation are not yet considered implemented.
Before beginning new development, inspect the current repository and verify its actual state rather than assuming that every planned task was completed.
The next development phase is the Supabase backend architecture audit and design.
Do not begin backend implementation until the architecture proposal has been reviewed and approved.