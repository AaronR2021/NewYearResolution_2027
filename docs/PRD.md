Life OS — Product Requirements Document

Version: 1.0

Status: Product requirements defined; implementation in progress

Product: Life OS

1. Product Vision

Life OS is a personal operating system designed to help its owner consistently record, understand and document their life.

It brings daily activities, personal development, work, fitness and long-term progress into one connected system.

The platform has three components:

Mobile application for recording daily activities.

Public website for documenting and sharing the journey.

Monthly reporting agent for generating structured progress reports.

The objective is to create a reliable, chronological record of how the owner's life evolves over time.

2. Product Objectives

Create a centralised record of daily activities.
Track sleep and physical fitness.
Record Career and Startup work independently.
Monitor habits and consistency.
Document physical transformation through progress photos.
Generate meaningful weekly, monthly and yearly analytics.
Publicly document the journey.
Generate monthly PDF reports for review and publication.

3. Target User

Initially, Life OS is designed for one owner.

The owner is the only person who can authenticate and modify records through the mobile application.

The public website is accessible to everyone without registration.

4. Product Ecosystem

4.1 Mobile Application

Technology: React Native + Expo.

Purpose:

Record daily information.
Edit historical records.
Track activities.
Upload progress photos.
Review analytics.
Approve monthly reports.

4.2 Public Website

Technology: Next.js.

Purpose:

Present the owner's journey publicly.
Display historical activity records.
Display analytics.
Showcase progress photos.
Publish monthly reports.

Visitors have read-only access.

4.3 Monthly Reporting Agent

Purpose:

Retrieve monthly records.
Calculate metrics.
Generate PDF reports.
Upload reports for owner review.
Publish reports only after manual approval.

5. Functional Requirements — Mobile Application

5.1 Main Dashboard

The main dashboard contains these sections:

Sleep.

Morning Routine.

Breaks.

Home workout.

Startup activities.

Career development.

Upskill everyday.

Gym progress.

Journey.

The dashboard should be scrollable, modular and easy to use.

5.2 Sleep Tracking

The owner can record:

Bedtime.
Wake-up time.

Saving a bedtime check-in records the phone as switched off.

Requirements:

Bedtime and wake-up are separate check-ins.
Wake-up can be recorded only after bedtime.
A wake-up without bedtime is not stored.
No mandatory timer or checkout workflow.
Each check-in records the current time when the button is tapped.
The Sleep screen does not show editable bedtime or wake-up fields.
The Sleep card shows only the total sleep duration for the selected day.
Calculate sleep duration automatically when both timestamps exist.
Associate the sleep record with the date on which sleep began.
Show incomplete records when wake-up is missing.
More than one sleep period may begin on the same date. Daily totals add those periods together.

5.2.1 Break Tracking

The owner can tap Start Break and End Break.
Each tap records the current time.
Break duration is calculated from those timestamps.
An optional reason may be saved with the break.
A new break cannot start until the current break has ended.

5.2.2 Morning Routine

The morning routine starts automatically when wake-up is recorded.
It stores a start time and an end time.
The mobile app shows the checklist:
Brush teeth and freshen up.
Drink warm tea with ginger.
Bath.
The owner marks each item with a checkbox.
A button records that the morning routine is over.
The public website shows only the time spent and total_done/total_tasks.
The website does not show the checklist items.

5.3 Home Workout

Logging a home workout means it was done.
A date with no home workout logs is missed.
A description is required.

More than one home workout may be recorded on the same date.

Home workouts are independent of gym attendance.

5.3.1 Upskill Everyday

Each day assigns three tasks.
The first task is always one interview question.
The remaining two tasks rotate from guestimate, root cause analysis, product design, and metric.
Upskill does not track start time or end time.
The owner marks completed tasks with checkboxes.
The public website shows total_done/total_tasks.

5.3.2 Journey

The Timeline pill is available on the dashboard and is hidden from the All view.
The owner can add YouTube links.
Each saved link stores the video title and thumbnail.

5.4 Career and Startup Activities

Career and Startup use one reusable activity management system.

The owner can:

Create activities.
Enter a custom activity title.
Record duration in minutes.
Add optional notes.
Edit historical activities.
Add multiple activities per day.

The Startup card also records startup time with a start time and an end time.
More than one startup session may be recorded on the same date.
Ending the morning routine starts startup time automatically.
Preset selection is no longer used.

Overlapping time entries must be detected and must not silently double-count time.

5.5 Habit Tracking

Habit APIs remain available. The Habits section is currently hidden in the mobile app and public website, and will be restored later.

Initial habits:

Klimless.

No smoking.

No social media scrolling.

Gym.

Each habit supports:

Completed.
Not completed.
Not recorded.

Missing records must not be interpreted as failed habits.

5.6 Gym Tracking

The owner can record daily gym attendance.

Attendance statuses:

Attended.
Did not attend.
Not recorded.

The owner can upload a progress photo only after 30 days have passed since the last successful upload. The first photo is allowed immediately.

Photo metadata:

Capture date.
Optional weight.
Optional notes.

Requirements:

Display photos chronologically.
Show the last successful photo upload date.
Calculate the next 30-day progress-photo target from that upload.
Do not base the countdown on gym attendance.

5.7 Monthly Report Approval

The owner can:

See when a report is ready.
Preview the generated PDF.
Approve publication.
Manage published and unpublished reports.

Reports must never be published automatically.

6. Functional Requirements — Public Website

The website is publicly accessible without authentication.

6.1 Home Page

Sections:

Hero introduction.
Personal journey introduction.
Life dimensions: Body, Work, Startup, Mind and Soul.
Current focus.
Progress overview.
Gym progress photo gallery.
Latest monthly report.
Recent reports.
Footer and social links.

Progress overview should include:

Gym attendance.
Average sleep.
Startup hours.
Career hours.

Allow relevant reporting periods such as 7 days, 30 days, 90 days and current year.

6.2.1 Timeline

A separate public page shows YouTube links as a vertical timeline.
The website navigation labels this page Timeline.
Each item shows a small thumbnail and title.
The most recently added link appears at the top.
The page does not show the date or time a link was added.

6.2 My Journey

One page with four viewing modes.

Daily View

Display:

Date.
Bedtime.
Phone-off status.
Wake-up time.
Sleep duration.
Morning routine duration and total_done/total_tasks.
Gym attendance.
Related progress photo, if available.
Home workout status.
Upskill total_done/total_tasks.
Startup time sessions with start and end times.
All Startup activities.
All Career activities.
Activity descriptions and durations.
Notes where available.

If data is absent, display not recorded.
A date with no home workout logs is displayed as missed.

Weekly View

Display a Monday–Sunday overview.

Include:

Seven-day activity grid.
Gym attendance count.
Average sleep.
Startup hours.
Career hours.
Sleep trends.
Work-hour trends.
Gym attendance.

Selecting a day opens its Daily View.

Monthly View

Display:

Monthly calendar heatmap.
Gym attendance.
Average sleep.
Bedtime and wake-up trends.
Startup hours.
Career hours.
Monthly activity trends.
Actual milestones from recorded activities.

No-data days must not be represented as low-activity days.

Yearly View

Display:

Monthly gym attendance.
Monthly average sleep.
Startup and Career hours.
Year-at-a-glance summary.
Year-over-year comparisons where sufficient data exists.

Selecting a month opens its Monthly View.

6.3 Monthly Reports

Display published reports in reverse chronological order.

Each report includes:

Month and year.
Title.
Description.
Publication date.
PDF viewing.
Download option.

Individual report pages should support PDF preview and previous/next report navigation.

Only published reports may be accessed publicly.

7. Monthly Reporting Agent

The agent executes on the last calendar day of each month.

Workflow:

Retrieve relevant records from Supabase.

Validate data.

Calculate monthly statistics.

Identify trends and milestones.

Generate a PDF.

Upload PDF to private staging storage.

Create report metadata.

Set report status to awaiting_review.

Make report available for owner preview.

Wait for manual approval.

Publish approved report to public storage.

Update report status to published.

Unpublished reports must remain private.

8. Analytics Requirements

Sleep

Daily sleep duration.
Weekly average sleep.
Monthly average sleep.
Yearly weighted average sleep.

Only complete bedtime/wake-up pairs count towards averages.
On the website, a day's rest is the full duration of every complete sleep that ended on that local date.
Continuous sleep that began the previous day and ended today counts entirely toward today.

Work

Daily Career hours.
Daily Startup hours.
Weekly totals.
Monthly totals.
Yearly totals.

Use activity duration without double-counting overlapping time.

Gym

Daily attendance.
Weekly attendance count.
Monthly attendance count.
Yearly attendance trends.

Habits

Completion percentage:

Completed / (Completed + Not completed) × 100

Not-recorded entries are excluded from the denominator.

Missing Data

Missing records must be distinguished from negative outcomes.

Examples:

No sleep record = not recorded.
Missing habit entry = not recorded.
Missing gym attendance entry = not recorded.

Do not automatically convert missing records to zero or failure.

9. Design Requirements

Mobile

Dark mode.
Near-black background.
Purple/violet/lavender accent palette.
Rounded cards.
Spacious layout.
Scrollable dashboard.
Minimal navigation complexity.

Website

Editorial visual style.
Dark-purple identity.
Spacious layouts.
Photo-led storytelling.
Responsive design.
Clear navigation.
Accessible typography.

10. Security and Access

ResourceOwnerPublic visitorPersonal recordsRead/writeRead-onlyActivity historyRead/writeRead-onlyProgress photosUpload/manageViewUnpublished reportsRead/manageNo accessPublished reportsRead/manageView/downloadAccount credentialsManageNo access

Only the owner can modify personal records.

The public website must not expose privileged credentials.

11. Non-Functional Requirements

Reliable data persistence.
Secure authentication.
Responsive website.
Maintainable codebase.
Reusable components.
Accurate date/time handling.
Efficient analytics queries.
Proper error handling.
Secure file storage.
Accessible interfaces.

12. Out of Scope for Initial Release

Unless explicitly approved later:

Multiple user accounts.
Social networking.
Public visitor accounts.
Community features.
Third-party integrations beyond required infrastructure.
Automated public report publishing.
Complex gamification.
Unnecessary administrative dashboards.

13. Development Status

Foundation phase

The project foundation has been developed through Cursor using:

Expo SDK 58.
React Native.
TypeScript.
Next.js foundation.
npm workspaces.
Shared package structure.
Supabase project structure.

The exact implementation must be verified against the repository.

Not yet approved or implemented

Final database schema.
RLS policies.
Google authentication integration.
Supabase Storage permissions.
Analytics views and RPC functions.
Product feature implementations.
Reporting automation.

Next phase

Complete the backend architecture audit and approve the database, security, storage and API design before implementation.

End of PRD