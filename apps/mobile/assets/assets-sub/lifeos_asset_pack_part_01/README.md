# Life OS Asset Pack — Part 01: Brand & Foundation

## Contents
- `branding/logo-primary.svg`: scalable horizontal wordmark.
- `branding/app-icon.svg`: scalable app icon.
- `icons/*.svg`: reusable 24x24 outline icons; inherit `currentColor`.
- `design-tokens.json`: initial palette, spacing, radius and typography tokens.
- `reference/asset_board_part_01.png`: visual direction reference board.

## Suggested use
Copy the folders into the mobile app's asset directory, for example:
`apps/mobile/assets/branding`, `apps/mobile/assets/icons`.
Keep SVGs as source assets and use an SVG renderer such as `react-native-svg` if the project supports it. Otherwise export SVGs to PNG at the required density.

## Notes
The reference board is a visual guide, not a source of exact production-ready individual images. The SVG logo and icon files are separate editable assets.
