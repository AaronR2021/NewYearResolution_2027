import { mondayOf, shiftLocalDate } from "@/lib/dates";
import { publicStorageUrl, supabase } from "@/lib/supabase";

export type SocialLink = {
  platform: string;
  label: string;
  url: string;
};

export type PublicProfile = {
  headline: string | null;
  introduction: string | null;
  current_focus: string | null;
  social_links: SocialLink[] | null;
};

export type PeriodSummary = {
  start_date: string;
  end_date: string;
  timezone: string;
  sleep_average_minutes: number | null;
  sleep_nights: number;
  sleep_status: string;
  gym_attended_days: number;
  habit_consistency: number | null;
  habit_status: string;
  career_minutes: number;
  startup_minutes: number;
  combined_minutes: number;
  period?: string;
};

export type DailySummary = {
  date: string;
  timezone: string;
  sleep: {
    status: string;
    bedtime_at?: string | null;
    wake_at?: string | null;
    phone_off?: boolean | null;
    duration_minutes?: number | null;
    complete?: boolean;
    sessions?: {
      id: string;
      bedtime_at: string | null;
      wake_at: string | null;
      duration_minutes: number | null;
      complete: boolean;
    }[];
  };
  breaks?: {
    status: string;
    duration_minutes?: number | null;
    sessions?: {
      id: string;
      started_at: string;
      ended_at: string | null;
      reason: string | null;
      duration_minutes: number | null;
      complete: boolean;
    }[];
  };
  morning_routine?: {
    status: string;
    started_at?: string | null;
    ended_at?: string | null;
    duration_minutes?: number | null;
    tasks_done?: number;
    tasks_total?: number;
  };
  upskill?: {
    status: string;
    sessions?: {
      id: string;
      description: string;
    }[];
  };
  startup_time?: {
    status: string;
    duration_minutes?: number | null;
    sessions?: {
      id: string;
      started_at: string;
      ended_at: string | null;
      duration_minutes: number | null;
      complete: boolean;
    }[];
  };
  morning_workout: {
    status: string;
    activity_description?: string | null;
    sessions?: {
      id: string;
      completed: boolean;
      activity_description: string | null;
    }[];
  };
  gym: {
    status: string;
    duration_minutes?: number | null;
    notes?: string | null;
  };
  habits: { habit_id: string; name: string; status: string }[];
  career_minutes: number;
  startup_minutes: number;
  combined_minutes: number;
  side_quests?: {
    id: string;
    title: string;
  }[];
  activities: {
    id: string;
    workstream: string;
    title: string;
    description: string | null;
    notes: string | null;
    duration_minutes: number;
    started_at: string | null;
    ended_at: string | null;
    is_milestone: boolean;
  }[];
};

export type WeeklySummary = PeriodSummary & { days: DailySummary[] };
export type MonthlySummary = PeriodSummary & {
  milestones: {
    id: string;
    workstream: string;
    title: string;
    activity_date: string;
    duration_minutes: number;
  }[];
};
export type YearlySummary = PeriodSummary & { months: PeriodSummary[] };

export type ProgressPhoto = {
  id: string;
  storage_path: string;
  captured_at: string;
  uploaded_at: string;
  weight_kg: number | null;
  notes: string | null;
};

export type PublishedReport = {
  report_month: string;
  reviewed_title: string | null;
  reviewed_description: string | null;
  public_storage_path: string;
  published_at: string;
};

export type JourneyVideo = {
  id: string;
  youtube_url: string;
  title: string;
  thumbnail_url: string;
  source: "youtube" | "substack" | "image" | "note";
  body: string | null;
};

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) {
    throw error;
  }
  return data as T;
}

export async function getPublicProfile(): Promise<PublicProfile | null> {
  const { data, error } = await supabase
    .from("public_profile")
    .select("headline, introduction, current_focus, social_links")
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function getOwnerTimezone(): Promise<string> {
  const { data, error } = await supabase.rpc("owner_calendar_timezone");
  if (error || typeof data !== "string" || !data) {
    return "Asia/Kolkata";
  }
  return data;
}

export async function getProgressOverview(period: string): Promise<PeriodSummary> {
  return rpc<PeriodSummary>("get_progress_overview", { period });
}

export async function getDailySummary(date: string): Promise<DailySummary> {
  return rpc<DailySummary>("get_daily_summary", { target_date: date });
}

export async function getWeeklySummary(weekStart: string): Promise<WeeklySummary> {
  return rpc<WeeklySummary>("get_weekly_summary", { week_start: weekStart });
}

export async function getMonthlySummary(year: number, month: number): Promise<MonthlySummary> {
  return rpc<MonthlySummary>("get_monthly_summary", { year, month });
}

export async function getYearlySummary(year: number): Promise<YearlySummary> {
  return rpc<YearlySummary>("get_yearly_summary", { year });
}

export async function listJourneyDays(
  startDate: string,
  endDate: string,
): Promise<DailySummary[]> {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return [];
  }

  const span = Math.round((end - start) / 86_400_000) + 1;
  if (span <= 7) {
    return listDailySummaries(startDate, endDate);
  }

  const weeks: string[] = [];
  let cursor = mondayOf(startDate);
  const lastMonday = mondayOf(endDate);
  while (cursor <= lastMonday) {
    weeks.push(cursor);
    cursor = shiftLocalDate(cursor, 7);
  }

  const summaries = await Promise.all(weeks.map((week) => getWeeklySummary(week)));
  const byDate = new Map<string, DailySummary>();
  for (const summary of summaries) {
    for (const day of summary.days) {
      if (day.date >= startDate && day.date <= endDate) {
        byDate.set(day.date, day);
      }
    }
  }

  return [...byDate.values()].sort((left, right) => left.date.localeCompare(right.date));
}

export async function listDailySummaries(
  startDate: string,
  endDate: string,
): Promise<DailySummary[]> {
  const dates: string[] = [];
  let cursor = startDate;

  while (cursor <= endDate) {
    dates.push(cursor);
    const [year, month, day] = cursor.split("-").map(Number);
    const next = new Date(Date.UTC(year, month - 1, day + 1));
    cursor = next.toISOString().slice(0, 10);
  }

  return Promise.all(dates.map((date) => getDailySummary(date)));
}

export async function getPublishedReport(reportMonth: string): Promise<PublishedReport | null> {
  const { data, error } = await supabase
    .from("v_published_reports")
    .select("report_month, reviewed_title, reviewed_description, public_storage_path, published_at")
    .eq("report_month", reportMonth)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function listProgressPhotos(): Promise<ProgressPhoto[]> {
  const { data, error } = await supabase
    .from("progress_photos")
    .select("id, storage_path, captured_at, uploaded_at, weight_kg, notes")
    .order("captured_at", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function listJourneyVideos(): Promise<JourneyVideo[]> {
  const { data, error } = await supabase
    .from("journey_videos")
    .select("id, youtube_url, title, thumbnail_url, source, body")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function listPublishedReports(): Promise<PublishedReport[]> {
  const { data, error } = await supabase
    .from("v_published_reports")
    .select("report_month, reviewed_title, reviewed_description, public_storage_path, published_at")
    .order("report_month", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export function photoUrl(path: string): string {
  return publicStorageUrl("gym-progress", path);
}

export function reportPdfUrl(path: string): string {
  return publicStorageUrl("monthly-reports-public", path);
}
