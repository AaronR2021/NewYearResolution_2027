import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = join(root, 'assets', 'assets-sub');
const assetsRoot = join(root, 'assets');

const copies = [
  ['lifeos_asset_pack_part_01/branding/logo-primary.svg', 'branding/logo-primary.svg'],
  ['lifeos_asset_pack_part_01/branding/app-icon.svg', 'branding/app-icon.svg'],

  ['lifeos_asset_pack_part_01/icons/home.svg', 'icons/navigation/home.svg'],
  ['lifeos_asset_pack_part_01/icons/calendar.svg', 'icons/navigation/calendar.svg'],
  ['lifeos_asset_pack_part_01/icons/profile.svg', 'icons/navigation/profile.svg'],
  ['lifeos_asset_pack_part_01/icons/settings.svg', 'icons/navigation/settings.svg'],
  ['lifeos_asset_pack_part_01/icons/track.svg', 'icons/navigation/track.svg'],
  ['lifeos_asset_pack_part_01/icons/progress.svg', 'icons/navigation/progress.svg'],
  ['lifeos_asset_pack_part_01/icons/reports.svg', 'icons/navigation/reports.svg'],
  ['lifeos_asset_pack_part_01/icons/camera.svg', 'icons/navigation/camera.svg'],

  ['lifeos_asset_pack_part_02/icons/body.svg', 'icons/dimensions/body.svg'],
  ['lifeos_asset_pack_part_02/icons/work.svg', 'icons/dimensions/work.svg'],
  ['lifeos_asset_pack_part_02/icons/startup.svg', 'icons/dimensions/startup.svg'],
  ['lifeos_asset_pack_part_02/icons/mind.svg', 'icons/dimensions/mind.svg'],
  ['lifeos_asset_pack_part_02/icons/soul.svg', 'icons/dimensions/soul.svg'],
  ['lifeos_asset_pack_part_01/icons/body.svg', 'icons/dimensions/body-outline.svg'],
  ['lifeos_asset_pack_part_01/icons/work.svg', 'icons/dimensions/work-outline.svg'],
  ['lifeos_asset_pack_part_01/icons/startup.svg', 'icons/dimensions/startup-outline.svg'],
  ['lifeos_asset_pack_part_01/icons/mind.svg', 'icons/dimensions/mind-outline.svg'],
  ['lifeos_asset_pack_part_01/icons/soul.svg', 'icons/dimensions/soul-outline.svg'],

  ['lifeos_asset_pack_part_04/icons/career.svg', 'icons/activities/career.svg'],
  ['lifeos_asset_pack_part_04/icons/startup.svg', 'icons/activities/startup.svg'],
  ['lifeos_asset_pack_part_04/icons/deep-work.svg', 'icons/activities/deep-work.svg'],
  ['lifeos_asset_pack_part_04/icons/meeting.svg', 'icons/activities/meeting.svg'],
  ['lifeos_asset_pack_part_04/icons/learning.svg', 'icons/activities/learning.svg'],
  ['lifeos_asset_pack_part_04/icons/planning.svg', 'icons/activities/planning.svg'],
  ['lifeos_asset_pack_part_04/icons/execution.svg', 'icons/activities/execution.svg'],
  ['lifeos_asset_pack_part_04/icons/sleep.svg', 'icons/activities/sleep.svg'],
  ['lifeos_asset_pack_part_04/icons/morning-workout.svg', 'icons/activities/morning-workout.svg'],
  ['lifeos_asset_pack_part_04/icons/gym.svg', 'icons/activities/gym.svg'],
  ['lifeos_asset_pack_part_04/icons/progress-photo.svg', 'icons/activities/progress-photo.svg'],
  ['lifeos_asset_pack_part_04/icons/duration.svg', 'icons/activities/duration.svg'],
  ['lifeos_asset_pack_part_04/icons/started-at.svg', 'icons/activities/started-at.svg'],
  ['lifeos_asset_pack_part_04/icons/ended-at.svg', 'icons/activities/ended-at.svg'],
  ['lifeos_asset_pack_part_04/icons/time-left.svg', 'icons/activities/time-left.svg'],
  ['lifeos_asset_pack_part_04/icons/goal.svg', 'icons/activities/goal.svg'],
  ['lifeos_asset_pack_part_04/icons/focus.svg', 'icons/activities/focus.svg'],
  ['lifeos_asset_pack_part_04/icons/streak.svg', 'icons/activities/streak.svg'],
  ['lifeos_asset_pack_part_04/icons/milestone.svg', 'icons/activities/milestone.svg'],
  ['lifeos_asset_pack_part_04/icons/achievement.svg', 'icons/activities/achievement.svg'],

  ['lifeos_asset_pack_part_04/icons/habit.svg', 'icons/habits/habit.svg'],
  ['lifeos_asset_pack_part_04/icons/klimless.svg', 'icons/habits/klimless.svg'],
  ['lifeos_asset_pack_part_04/icons/no-smoking.svg', 'icons/habits/no-smoking.svg'],
  ['lifeos_asset_pack_part_04/icons/no-social-media.svg', 'icons/habits/no-social-media.svg'],
  ['lifeos_asset_pack_part_01/icons/habit.svg', 'icons/habits/habit-outline.svg'],
  ['lifeos_asset_pack_part_01/icons/gym.svg', 'icons/habits/gym-outline.svg'],
  ['lifeos_asset_pack_part_01/icons/sleep.svg', 'icons/habits/sleep-outline.svg'],
  ['lifeos_asset_pack_part_01/icons/milestone.svg', 'icons/habits/milestone-outline.svg'],

  ['lifeos_asset_pack_part_07/icons/analytics.svg', 'icons/progress/analytics.svg'],
  ['lifeos_asset_pack_part_07/icons/trend-up.svg', 'icons/progress/trend-up.svg'],
  ['lifeos_asset_pack_part_07/icons/trend-down.svg', 'icons/progress/trend-down.svg'],
  ['lifeos_asset_pack_part_07/icons/clock.svg', 'icons/progress/clock.svg'],
  ['lifeos_asset_pack_part_07/icons/weight.svg', 'icons/progress/weight.svg'],
  ['lifeos_asset_pack_part_07/icons/balance.svg', 'icons/progress/balance.svg'],
  ['lifeos_asset_pack_part_07/icons/calendar.svg', 'icons/progress/calendar.svg'],
  ['lifeos_asset_pack_part_07/icons/sleep.svg', 'icons/progress/sleep.svg'],
  ['lifeos_asset_pack_part_07/icons/gym.svg', 'icons/progress/gym.svg'],
  ['lifeos_asset_pack_part_07/icons/habit.svg', 'icons/progress/habit.svg'],
  ['lifeos_asset_pack_part_07/icons/focus.svg', 'icons/progress/focus.svg'],
  ['lifeos_asset_pack_part_07/icons/report.svg', 'icons/progress/report.svg'],
  ['lifeos_asset_pack_part_07/icons/milestone.svg', 'icons/progress/milestone.svg'],

  ['lifeos_asset_pack_part_04/icons/completed.svg', 'icons/status/completed.svg'],
  ['lifeos_asset_pack_part_04/icons/not-completed.svg', 'icons/status/not-completed.svg'],
  ['lifeos_asset_pack_part_04/icons/not-recorded.svg', 'icons/status/not-recorded.svg'],
  ['lifeos_asset_pack_part_05/icons/status-completed.svg', 'icons/status/status-completed.svg'],
  ['lifeos_asset_pack_part_05/icons/status-in-progress.svg', 'icons/status/status-in-progress.svg'],
  ['lifeos_asset_pack_part_05/icons/status-not-started.svg', 'icons/status/status-not-started.svg'],
  ['lifeos_asset_pack_part_05/icons/status-skipped.svg', 'icons/status/status-skipped.svg'],
  ['lifeos_asset_pack_part_03/feature-icons/track.svg', 'icons/status/feature-track.svg'],
  ['lifeos_asset_pack_part_03/feature-icons/progress.svg', 'icons/status/feature-progress.svg'],
  ['lifeos_asset_pack_part_03/feature-icons/focus.svg', 'icons/status/feature-focus.svg'],
  ['lifeos_asset_pack_part_03/feature-icons/photos.svg', 'icons/status/feature-photos.svg'],

  ['lifeos_asset_pack_part_02/illustrations/body.svg', 'illustrations/dimensions/body.svg'],
  ['lifeos_asset_pack_part_02/illustrations/work.svg', 'illustrations/dimensions/work.svg'],
  ['lifeos_asset_pack_part_02/illustrations/startup.svg', 'illustrations/dimensions/startup.svg'],
  ['lifeos_asset_pack_part_02/illustrations/mind.svg', 'illustrations/dimensions/mind.svg'],
  ['lifeos_asset_pack_part_02/illustrations/soul.svg', 'illustrations/dimensions/soul.svg'],
  ['lifeos_asset_pack_part_02/illustrations/life-balance.svg', 'illustrations/dimensions/life-balance.svg'],

  ['lifeos_asset_pack_part_03/onboarding/onboarding_01.svg', 'illustrations/onboarding/onboarding-01.svg'],
  ['lifeos_asset_pack_part_03/onboarding/onboarding_02.svg', 'illustrations/onboarding/onboarding-02.svg'],
  ['lifeos_asset_pack_part_03/onboarding/onboarding_03.svg', 'illustrations/onboarding/onboarding-03.svg'],
  ['lifeos_asset_pack_part_03/welcome/welcome_morning.svg', 'illustrations/onboarding/welcome-morning.svg'],
  ['lifeos_asset_pack_part_03/welcome/welcome_evening.svg', 'illustrations/onboarding/welcome-evening.svg'],
  ['lifeos_asset_pack_part_03/welcome/welcome_night.svg', 'illustrations/onboarding/welcome-night.svg'],

  ['lifeos_asset_pack_part_05/empty-states/empty-activities.svg', 'illustrations/empty-states/activities.svg'],
  ['lifeos_asset_pack_part_05/empty-states/empty-gym.svg', 'illustrations/empty-states/gym.svg'],
  ['lifeos_asset_pack_part_05/empty-states/empty-habits.svg', 'illustrations/empty-states/habits.svg'],
  ['lifeos_asset_pack_part_05/empty-states/empty-sleep.svg', 'illustrations/empty-states/sleep.svg'],
  ['lifeos_asset_pack_part_05/empty-states/empty-photos.svg', 'illustrations/empty-states/photos.svg'],
  ['lifeos_asset_pack_part_05/empty-states/empty-reports.svg', 'illustrations/empty-states/reports.svg'],
  ['lifeos_asset_pack_part_05/empty-states/empty-milestones.svg', 'illustrations/empty-states/milestones.svg'],
  ['lifeos_asset_pack_part_05/empty-states/empty-focus.svg', 'illustrations/empty-states/focus.svg'],
  ['lifeos_asset_pack_part_05/empty-states/empty-presets.svg', 'illustrations/empty-states/presets.svg'],
  ['lifeos_asset_pack_part_04/empty-states/empty-activities.svg', 'illustrations/empty-states/compact-activities.svg'],
  ['lifeos_asset_pack_part_04/empty-states/empty-gym.svg', 'illustrations/empty-states/compact-gym.svg'],
  ['lifeos_asset_pack_part_04/empty-states/empty-habits.svg', 'illustrations/empty-states/compact-habits.svg'],
  ['lifeos_asset_pack_part_04/empty-states/empty-sleep.svg', 'illustrations/empty-states/compact-sleep.svg'],

  ['lifeos_asset_pack_part_05/feedback-states/loading.svg', 'illustrations/feedback/loading.svg'],
  ['lifeos_asset_pack_part_05/feedback-states/success.svg', 'illustrations/feedback/success.svg'],
  ['lifeos_asset_pack_part_05/feedback-states/error.svg', 'illustrations/feedback/error.svg'],
  ['lifeos_asset_pack_part_05/feedback-states/warning.svg', 'illustrations/feedback/warning.svg'],
  ['lifeos_asset_pack_part_05/feedback-states/offline.svg', 'illustrations/feedback/offline.svg'],
  ['lifeos_asset_pack_part_05/feedback-states/locked.svg', 'illustrations/feedback/locked.svg'],
  ['lifeos_asset_pack_part_05/feedback-states/published.svg', 'illustrations/feedback/published.svg'],
  ['lifeos_asset_pack_part_05/feedback-states/draft.svg', 'illustrations/feedback/draft.svg'],

  ['lifeos_asset_pack_part_05/achievements/achievement-unlocked.svg', 'illustrations/achievements/achievement-unlocked.svg'],
  ['lifeos_asset_pack_part_05/achievements/goal-completed.svg', 'illustrations/achievements/goal-completed.svg'],
  ['lifeos_asset_pack_part_05/achievements/milestone-reached.svg', 'illustrations/achievements/milestone-reached.svg'],
  ['lifeos_asset_pack_part_05/achievements/streak-3.svg', 'illustrations/achievements/streak-3.svg'],
  ['lifeos_asset_pack_part_05/achievements/streak-7.svg', 'illustrations/achievements/streak-7.svg'],
  ['lifeos_asset_pack_part_05/achievements/streak-30.svg', 'illustrations/achievements/streak-30.svg'],
  ['lifeos_asset_pack_part_07/achievements/consistency.svg', 'illustrations/achievements/consistency.svg'],
  ['lifeos_asset_pack_part_07/achievements/growth.svg', 'illustrations/achievements/growth.svg'],
  ['lifeos_asset_pack_part_07/achievements/focus.svg', 'illustrations/achievements/focus.svg'],
  ['lifeos_asset_pack_part_07/illustrations/growth-journey.svg', 'illustrations/growth/growth-journey.svg'],

  ['lifeos_asset_pack_part_06/hero-wallpapers/wallpaper_journey.svg', 'backgrounds/wallpapers/journey.svg'],
  ['lifeos_asset_pack_part_06/hero-wallpapers/wallpaper_peak.svg', 'backgrounds/wallpapers/peak.svg'],
  ['lifeos_asset_pack_part_06/hero-wallpapers/wallpaper_twilight.svg', 'backgrounds/wallpapers/twilight.svg'],
  ['lifeos_asset_pack_part_06/hero-wallpapers/wallpaper_sunrise.svg', 'backgrounds/wallpapers/sunrise.svg'],
  ['lifeos_asset_pack_part_06/hero-wallpapers/wallpaper_night-sky.svg', 'backgrounds/wallpapers/night-sky.svg'],

  ['lifeos_asset_pack_part_06/gradients/gradient_purple.svg', 'backgrounds/gradients/purple.svg'],
  ['lifeos_asset_pack_part_06/gradients/gradient_violet.svg', 'backgrounds/gradients/violet.svg'],
  ['lifeos_asset_pack_part_06/gradients/gradient_teal.svg', 'backgrounds/gradients/teal.svg'],
  ['lifeos_asset_pack_part_06/gradients/gradient_blue.svg', 'backgrounds/gradients/blue.svg'],
  ['lifeos_asset_pack_part_06/gradients/gradient_calm.svg', 'backgrounds/gradients/calm.svg'],
  ['lifeos_asset_pack_part_06/gradients/gradient_dawn.svg', 'backgrounds/gradients/dawn.svg'],
  ['lifeos_asset_pack_part_03/backgrounds/gradient-dawn.svg', 'backgrounds/gradients/onboarding-dawn.svg'],
  ['lifeos_asset_pack_part_03/backgrounds/gradient-midnight.svg', 'backgrounds/gradients/midnight.svg'],
  ['lifeos_asset_pack_part_03/backgrounds/gradient-purple.svg', 'backgrounds/gradients/onboarding-purple.svg'],
  ['lifeos_asset_pack_part_03/backgrounds/gradient-twilight.svg', 'backgrounds/gradients/twilight.svg'],

  ['lifeos_asset_pack_part_06/textures/texture_waves.svg', 'backgrounds/textures/waves.svg'],
  ['lifeos_asset_pack_part_06/textures/texture_topography.svg', 'backgrounds/textures/topography.svg'],
  ['lifeos_asset_pack_part_06/textures/texture_grain.svg', 'backgrounds/textures/grain.svg'],
  ['lifeos_asset_pack_part_06/textures/texture_contour.svg', 'backgrounds/textures/contour.svg'],

  ['lifeos_asset_pack_part_06/overlays/overlay_purple.svg', 'backgrounds/overlays/purple.svg'],
  ['lifeos_asset_pack_part_06/overlays/overlay_violet.svg', 'backgrounds/overlays/violet.svg'],
  ['lifeos_asset_pack_part_06/overlays/overlay_teal.svg', 'backgrounds/overlays/teal.svg'],
  ['lifeos_asset_pack_part_06/overlays/overlay_warm.svg', 'backgrounds/overlays/warm.svg'],

  ['lifeos_asset_pack_part_06/section-banners/banner_tree.svg', 'backgrounds/banners/tree.svg'],
  ['lifeos_asset_pack_part_06/section-banners/banner_galaxy.svg', 'backgrounds/banners/galaxy.svg'],
  ['lifeos_asset_pack_part_06/section-banners/banner_sunrise.svg', 'backgrounds/banners/sunrise.svg'],
  ['lifeos_asset_pack_part_06/section-banners/banner_mountains.svg', 'backgrounds/banners/mountains.svg'],
  ['lifeos_asset_pack_part_02/banners/body-banner.svg', 'backgrounds/banners/body.svg'],
  ['lifeos_asset_pack_part_02/banners/work-banner.svg', 'backgrounds/banners/work.svg'],
  ['lifeos_asset_pack_part_02/banners/startup-banner.svg', 'backgrounds/banners/startup.svg'],
  ['lifeos_asset_pack_part_02/banners/mind-banner.svg', 'backgrounds/banners/mind.svg'],
  ['lifeos_asset_pack_part_02/banners/soul-banner.svg', 'backgrounds/banners/soul.svg'],

  ['lifeos_asset_pack_part_07/rings/progress_ring_25.svg', 'progress/rings/ring-25.svg'],
  ['lifeos_asset_pack_part_07/rings/progress_ring_50.svg', 'progress/rings/ring-50.svg'],
  ['lifeos_asset_pack_part_07/rings/progress_ring_75.svg', 'progress/rings/ring-75.svg'],
  ['lifeos_asset_pack_part_07/rings/progress_ring_90.svg', 'progress/rings/ring-90.svg'],
  ['lifeos_asset_pack_part_07/charts/bar-chart.svg', 'progress/charts/bar-chart.svg'],
  ['lifeos_asset_pack_part_07/charts/line-chart.svg', 'progress/charts/line-chart.svg'],
  ['lifeos_asset_pack_part_07/charts/area-chart.svg', 'progress/charts/area-chart.svg'],
  ['lifeos_asset_pack_part_07/charts/stacked-bars.svg', 'progress/charts/stacked-bars.svg'],
  ['lifeos_asset_pack_part_07/cards/stat-card.svg', 'progress/cards/stat-card.svg'],
  ['lifeos_asset_pack_part_07/cards/summary-card.svg', 'progress/cards/summary-card.svg'],
  ['lifeos_asset_pack_part_07/cards/comparison-card.svg', 'progress/cards/comparison-card.svg'],

  ['lifeos_asset_pack_part_01/reference/asset_board_part_01.png', 'reference/asset-board-part-01.png'],
  ['lifeos_asset_pack_part_03/reference/asset_board_part_03.png', 'reference/asset-board-part-03.png'],
  ['lifeos_asset_pack_part_04/reference/asset_board_part_04.png', 'reference/asset-board-part-04.png'],
  ['lifeos_asset_pack_part_05/reference/asset_board_part_05.png', 'reference/asset-board-part-05.png'],
  ['lifeos_asset_pack_part_06/reference/backgrounds_board_primary.png', 'reference/backgrounds-board-primary.png'],
  ['lifeos_asset_pack_part_06/reference/backgrounds_board_extended.png', 'reference/backgrounds-board-extended.png'],
  ['lifeos_asset_pack_part_07/reference/analytics_asset_board.png', 'reference/analytics-asset-board.png'],
  ['lifeos_asset_pack_part_01/design-tokens.json', 'reference/design-tokens.json'],
  ['lifeos_asset_pack_part_04/presets/tracking-presets.json', 'reference/tracking-presets.json'],
];

function uniquifySvg(svg, prefix) {
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const uniqueIds = [...new Set(ids)].sort((a, b) => b.length - a.length);
  let output = svg;

  for (const id of uniqueIds) {
    const next = `${prefix}-${id}`;
    output = output.replaceAll(`id="${id}"`, `id="${next}"`);
    output = output.replaceAll(`url(#${id})`, `url(#${next})`);
    output = output.replaceAll(`href="#${id}"`, `href="#${next}"`);
    output = output.replaceAll(`xlink:href="#${id}"`, `xlink:href="#${next}"`);
  }

  return output;
}

function ensureDir(filePath) {
  mkdirSync(dirname(filePath), { recursive: true });
}

for (const [from, to] of copies) {
  const source = join(sourceRoot, from);
  const destination = join(assetsRoot, to);
  ensureDir(destination);

  if (extname(source) === '.svg') {
    const prefix = to.replaceAll('\\', '/').replace(/\.svg$/, '').replaceAll('/', '-');
    const svg = uniquifySvg(readFileSync(source, 'utf8'), prefix);
    writeFileSync(destination, svg);
  } else {
    copyFileSync(source, destination);
  }
}

console.log(`Copied ${copies.length} production assets. Original packs remain in assets/assets-sub.`);
