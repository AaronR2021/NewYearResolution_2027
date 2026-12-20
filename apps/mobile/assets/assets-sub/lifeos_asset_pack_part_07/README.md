# Life OS Asset Pack — Part 07: Progress & Analytics

## Contents
- `icons/`: trend, calendar, clock, gym, sleep, habit, focus, weight, report, milestone, achievement, balance and analytics icons.
- `rings/`: editable 25%, 50%, 75% and 90% progress-ring examples.
- `charts/`: bar, line, area and stacked-bar SVG chart style references.
- `cards/`: stat, comparison and summary card visual references.
- `achievements/`: consistency, growth and focus badge artwork.
- `illustrations/`: growth journey visual.
- `reference/`: generated analytics asset board.

## Important implementation rules
- All chart values, percentages, streaks and comparisons must be calculated from actual database records.
- The SVG chart samples are visual references only. Do not use their plotted shapes as real user data.
- Do not imply a score for a life dimension unless the product has a defined calculation for it.
- Distinguish missing data from zero activity.
- Keep chart labels and accessible descriptions in native UI, not baked into images.

## Suggested UI implementation
Use a charting library for live data visualisations and use these SVGs as style references, icons and decorative assets. Prefer simple charts with clear units, date ranges and accessible summaries.
