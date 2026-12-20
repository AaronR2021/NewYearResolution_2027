# Life OS mobile asset inventory

Original downloads remain in `apps/mobile/assets/assets-sub/`. Production copies live in the folders below.

## Source packs

| Pack | Purpose | Files |
| --- | --- | --- |
| Part 01 | Brand, core icons, design tokens | 21 |
| Part 02 | Life dimension icons, illustrations, banners | 17 |
| Part 03 | Onboarding, welcome, feature icons, gradients | 20 |
| Part 04 | Activity and tracking icons, compact empty states, presets | 36 |
| Part 05 | Empty states, feedback, achievements, status icons | 29 |
| Part 06 | Wallpapers, gradients, textures, overlays, banners | 28 |
| Part 07 | Analytics icons, rings, charts, cards, badges | 26 |

Total source files: 177  
SVG: 161  
PNG reference boards: 7  
JSON: 2  
README: 7  
ZIP archives: none, packs were already extracted

## Production copies

Total production files: 167  
SVG: 158  
PNG reference boards: 7  
JSON: 2

Hash-duplicate SVGs omitted from production copies:
- Part 03 `milestone.svg` matches Part 07 `milestone.svg`
- Part 03 `photos.svg` matches Part 04 `progress-photo.svg`
- Part 03 `reports.svg` matches Part 07 `report.svg`
- Part 04 `achievement.svg` matches Part 07 `achievement.svg`

## Audit notes

- All 161 source SVG files parsed as valid SVG documents with a viewBox or explicit size.
- No unsupported formats were found.
- Naming mixes kebab-case and snake_case in the original packs. Production copies use kebab-case.
- Same filenames with different artwork appear across packs, especially `gym.svg`, `habit.svg`, `sleep.svg`, and the Part 04 vs Part 05 empty states.
- `logo-horizontal.svg` was not included in Part 01. The pack provides `logo-primary.svg` and `app-icon.svg`.
- Part 02 has no reference board PNG.
- Production SVG copies uniquify internal IDs so gradients remain stable when several assets render on one screen.

## Production structure

```
apps/mobile/assets/
├── branding/
├── icons/{navigation,dimensions,activities,habits,progress,status}/
├── illustrations/{dimensions,onboarding,empty-states,feedback,achievements,growth}/
├── backgrounds/{wallpapers,gradients,textures,overlays,banners}/
├── progress/{rings,charts,cards}/
├── reference/
└── assets-sub/   # original packs, unchanged
```
