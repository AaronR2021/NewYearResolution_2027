# Life OS Asset Pack — Part 04: Activity & Tracking

## Contents
- `icons/`: SVG icons for Career, Startup, deep work, meetings, learning, planning, execution, sleep, morning workout, gym, photos, habits, status and milestone states.
- `empty-states/`: simple SVG illustrations for activities, gym, sleep and habits.
- `presets/tracking-presets.json`: suggested UI labels and status identifiers. Treat these as UI defaults only; the approved database and PRD remain authoritative for stored data.
- `reference/asset_board_part_04.png`: generated visual direction board.

## Important product mapping
- Career and Startup are separate workstreams in one shared activity system.
- Sleep bedtime and wake-up are independent check-ins.
- Morning workout is separate from gym attendance.
- Habit states are completed, not completed and not recorded. Missing rows mean not recorded.
- Activity duration may be manually entered or derived from start/end timestamps.
- Do not add a mandatory timer.

## React Native integration
Use SVGs as source assets. Verify the app's existing Expo dependencies before adding an SVG renderer. UI controls, labels, status chips and preset cards should be native components, not screenshots.
