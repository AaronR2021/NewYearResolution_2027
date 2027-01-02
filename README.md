Life OS

A personal operating system for tracking daily activities, documenting progress and understanding long-term personal development.

Life OS brings personal fitness, sleep, work, startup activities and habits into one connected platform.

The ecosystem consists of a mobile application, a public website and an automated monthly reporting agent.

1. Project Vision

Document the journey. Measure the progress. Understand the patterns.

Life OS is designed to create a chronological record of everyday life and turn that information into meaningful insights.

It is built around three connected systems:

Mobile application for daily recording.
Public website for sharing the journey.
Monthly reporting agent for generating progress reports.

Supabase acts as the single source of truth.

2. Technology Stack

ComponentTechnologyMobile applicationReact Native + ExpoMobile languageTypeScriptPublic websiteNext.jsWebsite languageTypeScriptBackendSupabaseDatabasePostgreSQLAuthenticationSupabase AuthStorageSupabase StorageServer-side functionsSupabase Edge FunctionsPackage managernpm workspacesHostingVercelVersion controlGitHubIDECursor

3. Repository Structure

lifeOS/

│

├── apps/

│   ├── mobile/

│   └── website/

│

├── packages/

│   ├── shared-types/

│   ├── shared-utils/

│   └── shared-validation/

│

├── supabase/

│   ├── migrations/

│   └── functions/

│

├── docs/

│   ├── PRD.md

│   ├── TECHNICAL_SPEC.md

│   └── DEVELOPMENT_LOG.md

│

├── AGENTS.md

├── README.md

├── package.json

├── package-lock.json

└── .gitignore

4. Core Features

Mobile Application

Sleep tracking.
Morning routine tracking.
Secondary Workout tracking.
Career activity tracking.
Upskill everyday tracking, currently hidden.
Journey YouTube, Substack, image, and note timeline.
Startup activity tracking.
Startup time tracking.
Gym attendance.
Progress photo uploads.
Monthly report review and approval.
Daily todos on each dashboard card.
Side Quests on the main page.

Public Website

Personal introduction.
Daily journey.
Completed side quests for each day.
Timeline of YouTube and Substack links.
Weekly overview.
Monthly overview.
Yearly overview.
Sleep analytics.
Career and Startup activity analytics.
Gym progress gallery.
Published monthly PDF reports.

Monthly Reporting Agent

Monthly data retrieval.
Statistical analysis.
Progress summaries.
PDF generation.
Private report staging.
Manual owner approval.
Public report publication.

5. Development Status

The project foundation phase has been initiated using Cursor.

The intended foundation includes:

Expo SDK 58 mobile application.
Next.js website foundation.
npm workspace configuration.
Shared TypeScript packages.
Supabase project structure.

Actual completion should be verified against the repository before relying on these components.

The hosted PostgreSQL schema, Row Level Security policies, client grants, storage buckets, views, analytics RPCs, Edge Functions, and Google owner authentication are in place. The owner has signed in, and the mobile app now includes Google sign-in, Sleep, Morning Routine, Home Workout, Career and Startup activities, and Gym. Habit APIs remain in place, and the Habits section is currently hidden. The public website now shows Home, My Journey, and published Monthly Reports from live public data. The following is still pending:

Reporting automation.

6. Getting Started

Prerequisites

Node.js 22.13 or newer.
npm.
Git.
Cursor.
GitHub account.

Clone the repository

git clone https://github.com/AaronR2021/NewYearResolution_2027.git

cd NewYearResolution_2027

Install dependencies

Once the npm workspace configuration is in place:

npm install

Run the mobile application

npm run mobile

Run the website

npm run website

The exact scripts must match the root package.json.

7. Environment Variables

Create environment files based on the relevant .env.example files.

Expected client configuration includes:

EXPO_PUBLIC_SUPABASE_URL=

EXPO_PUBLIC_SUPABASE_ANON_KEY=

Website configuration may include:

NEXT_PUBLIC_SUPABASE_URL=

NEXT_PUBLIC_SUPABASE_ANON_KEY=

Privileged server-side credentials must remain exclusively in secure server environments.

Never commit actual secrets to GitHub.

8. Development Principles

Build product functionality incrementally.
Use Cursor as the primary development environment.
Maintain TypeScript throughout the project.
Use reusable components.
Keep Supabase as the single source of truth.
Test features before considering them complete.
Preserve historical records.
Distinguish missing data from negative outcomes.
Implement security from the beginning.
Keep documentation updated.

9. Project Documentation

DocumentPurposeAGENTS.mdPersistent development instructions for Cursordocs/PRD.mdProduct requirementsdocs/TECHNICAL_SPEC.mdTechnical architecture and implementation specificationsdocs/DEVELOPMENT_LOG.mdDevelopment progress and decisions

10. Development Roadmap

Development environment and GitHub setup.

Project foundation and monorepo.

Backend architecture and database design.

Supabase authentication and security.

Mobile application development.

Public website development.

Monthly reporting agent.

Integration testing.

Deployment and launch.

11. Repository

GitHub:

https://github.com/AaronR2021/NewYearResolution_2027

Life OS — Your life, documented in one place.