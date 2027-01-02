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
Upload Timeline images.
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

Secondary Workout.

Startup activities.

Career development.

Upskill everyday, currently hidden.

Gym progress.

Journey.

Mental Evolution.

The dashboard should be scrollable, modular and easy to use.
Each dashboard card has an eye button and a plus button in the top right.
The plus button opens a popup where the owner can add one or more todos for that card today.
The plus popup also lists that card's todos, and each todo can be deleted.
The eye button opens a popup that lists those todos as checkboxes.
Tapping a checkbox marks that todo as done.
Each listed todo can be deleted.
If the card has no todos, the eye button has no status border.
If any todo is still pending, the eye button has a yellow border.
If every todo is done, the eye button has a green border.
Card todos stay on the owner app and are not shown on the public website.
The main page has a floating plus button that opens Side Quests.
The owner can add a side quest, assign the date it should be done, complete it, or delete it.
Pending, Done, and All views are available, and Pending is the default.
A side quest due today has a red border.
Pending side quests stay on the owner app.
Completed side quests appear on the public website.
The main page heading shows "X days left" until the next milestone.
The first milestone is 30 March 2027.
After that date, milestones continue every 90 days and end on 1 January 2028.
The dashboard subtitle shows the remaining time as "X hours Y minutes till next milestone".
Monday to Friday it counts down to 4:30pm.
Saturday it counts down to 5:30pm.
Sunday it counts down to 2:30pm.
After that day's afternoon milestone it counts down to 9:30pm.
From 9:30pm it counts down to 4:00am.
At 4:00am the cycle returns to that day's afternoon milestone.
On Saturday the dashboard shows a highlighted Attend mass at 6pm section above Sleep.
The Gym card stays visible on Saturday.
The All pill still shows every other Saturday card.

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
The Sleep card shows the total sleep duration for the current day.
Each sleep duration for that day is listed with a delete action.
A sleep duration can be deleted only when it belongs to the current day.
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
Drink warm tea.
Bath.
The owner marks each item with a checkbox.
A button records that the morning routine is over.
The Morning Routine card hides for that day only after all 3 checks are complete and the owner taps the end button.
The public website shows only the time spent and total_done/total_tasks.
The website does not show the checklist items.

5.3 Secondary Workout

The card title is Secondary Workout.
Logging a secondary workout means it was done.
A date with no secondary workout logs is missed.
A description is required.

More than one secondary workout may be recorded on the same date.

Secondary workouts are independent of gym attendance.

5.3.1 Upskill Everyday

The Upskill everyday card and pill are currently hidden in the mobile app.
The public website currently hides the Upskill card.
Upskill APIs and stored records remain available.
Upskill is logged like secondary workout.
A description is required.
More than one upskill log may be recorded on the same date.
Upskill does not track start time or end time.

5.3.2 Mental Evolution

The mobile app shows a Mental Evolution card at the end of All, with its own pill.
The card is hidden from the public website.
Each day has checkboxes. Ticks are saved so progress can be tracked.
From 26 December 2026 through 31 January 2027 the tasks are focusing on breathing (10min) and art of active listening.
From 1 February 2027 through 31 March 2027 the tasks are focusing on breathing (15min) and art of improving working memory.
From April 2027 the breathing task increases by 2 minutes each month, and that month adds one art skill:
April art of communication, May art of negotiation, June art of flirting, July art of sex, August art of emotional connection, September art of engaging story telling, October art of landing jokes, November art of Remote Viewing, December art of intuition.
The card is hidden after 31 December 2027.

5.3.3 Journey

The Timeline pill is available on the dashboard and is hidden from the All view.
The Timeline pill uses a distinct purple background that follows the dark theme.
A selected dashboard pill uses a filled purple background so the current filter is visible.
The owner can add YouTube or Substack links.
Tapping a YouTube or Substack item on the Timeline card opens that link.
Tapping an uploaded image does nothing.
The owner can also upload an image with a title from the Timeline card.
Save stays unavailable until both the title and image are present.
Uploaded images are compressed before they are stored.
The Timeline card also has a Notes pill. Tapping it opens a modal where the owner can write a note.
Saved notes appear on the Timeline in the app and on the public website.
If a note is long, the website shows a Show more button to expand the content.
Each saved link or image stores the title and thumbnail.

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
Startup time starts only when the owner taps Start startup.
More than one startup session may be recorded on the same date.
The owner can delete a startup session or startup activity log that belongs to the current day.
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

The gym card records attendance only. Progress photo upload is no longer shown on that card.
Existing progress photo records and the public gallery remain available.

Existing photo metadata remains stored for the public gallery:

Capture date.
Optional weight.
Optional notes.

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

A separate public page shows YouTube links, Substack links, and uploaded images as a vertical timeline.
The website navigation labels this page Timeline.
Each item shows a small thumbnail and title.
The most recently added item appears at the top.
The page does not show the date or time an item was added.

6.2 My Journey

One page with four viewing modes.

Daily View

Display:

Date.
Sleep duration.
Morning routine duration and total_done/total_tasks.
Gym attendance.
Related progress photo, if available.
Secondary Workout status.
Completed side quests for that day.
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