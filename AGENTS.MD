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

Morning Routine.

Breaks.

Secondary Workout.

Startup activities.

Career development.

Upskill everyday, currently hidden.

Gym progress.

Journey.

Mental Evolution.

On Saturday the dashboard shows a highlighted attend mass at 6pm section above Sleep.
The Gym card stays visible on Saturday.
The All pill still shows every other Saturday card.
Each dashboard card has plus and eye buttons for that day's todos.
Plus adds todos and lists them with Delete. Eye lists them as checkboxes and marks a tapped todo as done.
The eye border is yellow while any todo is pending and green when every todo is done.
The main page has a floating plus button that opens Side Quests.
The owner can add a side quest, assign a due date, complete it, or delete it.
Pending, Done, and All views are available, and Pending is the default.
A side quest due today has a red border.
Pending side quests stay on the owner app.
Completed side quests appear on My Journey in a daily card for the day they were completed.

4.2 Public Website
The website is completely public.
Visitors must not need to sign in.
It displays:
Daily activity history.
Sleep history.
Career and Startup activities.
Completed side quests for that day.
Gym attendance.
Weekly, monthly and yearly analytics.
Published monthly PDF reports.
Journey YouTube, Substack, uploaded image, and note timeline.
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
The owner can delete a sleep duration that belongs to the current day.
Morning Routine
The morning routine starts automatically when wake-up is recorded.
The app shows the checklist: brush teeth and freshen up, drink warm tea, and bath.
The owner marks tasks with checkboxes and taps a button when the morning routine is over.
The routine stores a start time and end time.
The Morning Routine card and pill hide for that day only after all 3 checks are complete and the owner taps Morning routine over.
The public website shows only the time spent and total_done/total_tasks.
Secondary Workout
The card title is Secondary Workout.
Logging a secondary workout means it was done.
A date with no secondary workout logs is missed.
A description is required.
Allow more than one secondary workout on the same date.
Keep secondary workouts separate from gym attendance.
Upskill Everyday
The Upskill everyday card and pill are currently hidden in the mobile app.
The public website currently hides the Upskill card.
Upskill APIs and stored records remain available.
Upskill is logged like secondary workout.
A description is required.
Allow more than one upskill log on the same date.
Upskill does not track start time or end time.
Journey
The Journey pill is hidden from the All dashboard view.
The Timeline pill uses a distinct purple background that follows the dark theme.
A selected dashboard pill uses a filled purple background so the current filter is visible.
The owner can add YouTube or Substack links.
Tapping a YouTube or Substack item on the Timeline card opens that link.
Tapping an uploaded image does nothing.
The owner can also upload an image with a title from the Timeline card.
Image uploads are compressed before they are saved.
The Timeline card also has a Notes pill. Tapping it opens a modal where the owner can write a note.
Saved notes appear on the Timeline in the app and on the public website.
If a note is long, the website shows a Show more button to expand the content.
The public website shows a separate Timeline page with a small thumbnail and title for links and images.
Items appear in the order they were added, with the most recent at the top.
The website does not show the date or time an item was added.
Mental Evolution
The mobile app shows a daily checkbox card called Mental Evolution.
Ticks are stored in the database for owner progress tracking.
The public website does not show Mental Evolution.
The card runs from 26 December 2026 through 31 December 2027.
Career and Startup Activities
Use one reusable activity system for both workstreams.
Each activity supports:
Career or Startup classification.
Activity title.
Description.
Date.
Duration or start/end timestamps.
Optional notes.
Historical editing.
Multiple activities can be recorded on the same day.
Detect overlapping activity times and do not silently double-count time.
Startup time is tracked with start and end timestamps.
Startup time starts only when the owner taps Start startup.
More than one startup session may be recorded on the same date.
The owner can delete a startup session or startup activity log that belongs to the current day.
Preset selection is no longer used.
Habits
Habit APIs and stored records remain available.
The Habits section is currently hidden in the mobile app and public website, and will be restored later.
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
The gym card no longer uploads progress photos.
Progress photo APIs, stored photos, and the public gallery remain available.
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