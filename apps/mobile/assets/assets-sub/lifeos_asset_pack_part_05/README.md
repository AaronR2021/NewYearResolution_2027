# Life OS Asset Pack — Part 05: Empty States & Feedback

## Contents
- `empty-states/`: empty-state SVGs for activities, gym, photos, reports, habits, milestones, focus, sleep and presets.
- `feedback-states/`: loading, success, error, warning, offline, locked, published and draft SVGs.
- `achievements/`: editable streak and milestone badge SVGs.
- `icons/`: step/state indicators.
- `reference/asset_board_part_05.png`: visual reference board.

## Product semantics
- Empty states explain what is missing and offer a relevant next action.
- Not recorded is not the same as not completed.
- A report is not public until manually published.
- Loading, success and error messages must be driven by real application state. Do not show success before an operation succeeds.
- Achievement artwork is decorative; streak values must come from actual recorded data.

## Integration
Use these SVG files as source assets. Keep all text, accessibility labels and actions as native React Native UI elements.
