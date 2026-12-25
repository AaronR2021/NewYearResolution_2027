export const assets = {
  branding: {
    logo: "/assets/branding/logo-primary.svg",
    icon: "/assets/branding/app-icon.svg",
  },
  icons: {
    home: "/assets/icons/navigation/home.svg",
    track: "/assets/icons/navigation/track.svg",
    progress: "/assets/icons/navigation/progress.svg",
    reports: "/assets/icons/navigation/reports.svg",
    calendar: "/assets/icons/navigation/calendar.svg",
    camera: "/assets/icons/navigation/camera.svg",
    body: "/assets/icons/dimensions/body.svg",
    work: "/assets/icons/dimensions/work.svg",
    startup: "/assets/icons/dimensions/startup.svg",
    mind: "/assets/icons/dimensions/mind.svg",
    soul: "/assets/icons/dimensions/soul.svg",
    sleep: "/assets/icons/activities/sleep.svg",
    morningWorkout: "/assets/icons/activities/morning-workout.svg",
    gym: "/assets/icons/activities/gym.svg",
    career: "/assets/icons/activities/career.svg",
    activitiesStartup: "/assets/icons/activities/startup.svg",
    progressPhoto: "/assets/icons/activities/progress-photo.svg",
    milestone: "/assets/icons/activities/milestone.svg",
    duration: "/assets/icons/activities/duration.svg",
    klimless: "/assets/icons/habits/klimless.svg",
    noSmoking: "/assets/icons/habits/no-smoking.svg",
    noSocialMedia: "/assets/icons/habits/no-social-media.svg",
    habit: "/assets/icons/habits/habit.svg",
    gymOutline: "/assets/icons/habits/gym-outline.svg",
    completed: "/assets/icons/status/completed.svg",
    notCompleted: "/assets/icons/status/not-completed.svg",
    notRecorded: "/assets/icons/status/not-recorded.svg",
    analytics: "/assets/icons/progress/analytics.svg",
    progressSleep: "/assets/icons/progress/sleep.svg",
    progressGym: "/assets/icons/progress/gym.svg",
    progressHabit: "/assets/icons/progress/habit.svg",
    report: "/assets/icons/progress/report.svg",
    focus: "/assets/icons/progress/focus.svg",
  },
  photography: {
    hero: "/assets/photography/hero-night.jpg",
    journey: "/assets/photography/journey-ridge.jpg",
    atmosphere: "/assets/photography/atmosphere.jpg",
  },
  illustrations: {
    body: "/assets/illustrations/dimensions/body.svg",
    work: "/assets/illustrations/dimensions/work.svg",
    startup: "/assets/illustrations/dimensions/startup.svg",
    mind: "/assets/illustrations/dimensions/mind.svg",
    soul: "/assets/illustrations/dimensions/soul.svg",
    lifeBalance: "/assets/illustrations/dimensions/life-balance.svg",
    emptyPhotos: "/assets/illustrations/empty-states/photos.svg",
    emptyReports: "/assets/illustrations/empty-states/reports.svg",
    emptySleep: "/assets/illustrations/empty-states/sleep.svg",
    emptyHabits: "/assets/illustrations/empty-states/habits.svg",
    emptyGym: "/assets/illustrations/empty-states/gym.svg",
    emptyActivities: "/assets/illustrations/empty-states/activities.svg",
    emptyMilestones: "/assets/illustrations/empty-states/milestones.svg",
    emptyFocus: "/assets/illustrations/empty-states/focus.svg",
    error: "/assets/illustrations/feedback/error.svg",
    published: "/assets/illustrations/feedback/published.svg",
  },
} as const;

const currentColorIcons = new Set<string>([
  assets.icons.home,
  assets.icons.track,
  assets.icons.progress,
  assets.icons.reports,
  assets.icons.calendar,
  assets.icons.camera,
  assets.icons.gymOutline,
]);

export function usesCurrentColor(src: string): boolean {
  return currentColorIcons.has(src);
}

export function habitIcon(name: string): string {
  if (name === "Klimless") {
    return assets.icons.klimless;
  }
  if (name === "No smoking") {
    return assets.icons.noSmoking;
  }
  if (name === "No social media scrolling") {
    return assets.icons.noSocialMedia;
  }
  if (name === "Gym") {
    return assets.icons.gymOutline;
  }
  return assets.icons.habit;
}

export function statusIcon(status: string | null | undefined): string {
  if (status === "completed" || status === "attended") {
    return assets.icons.completed;
  }
  if (status === "not_completed" || status === "not_attended" || status === "missed") {
    return assets.icons.notCompleted;
  }
  return assets.icons.notRecorded;
}
