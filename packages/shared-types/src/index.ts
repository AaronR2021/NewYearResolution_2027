export type RecordStatus = 'completed' | 'not_completed' | 'not_recorded';

export type SleepLog = {
  id: string;
  user_id: string;
  sleep_date: string;
  bedtime_at: string | null;
  phone_off: boolean | null;
  wake_at: string | null;
};

export type BreakLog = {
  id: string;
  user_id: string;
  break_date: string;
  started_at: string;
  ended_at: string | null;
  reason: string | null;
};

export type StartupSession = {
  id: string;
  user_id: string;
  session_date: string;
  started_at: string;
  ended_at: string | null;
};

export type UpskillDay = {
  id: string;
  user_id: string;
  task_date: string;
  tasks_done: number;
  tasks_total: number;
};

export type UpskillTask = {
  id: string;
  day_id: string;
  user_id: string;
  title: string;
  sort_order: number;
  completed: boolean;
  completed_at: string | null;
};

export type UpskillLog = {
  id: string;
  user_id: string;
  log_date: string;
  description: string;
};

export type MentalEvolutionDay = {
  id: string;
  user_id: string;
  task_date: string;
  tasks_done: number;
  tasks_total: number;
};

export type MentalEvolutionTask = {
  id: string;
  day_id: string;
  user_id: string;
  title: string;
  sort_order: number;
  completed: boolean;
  completed_at: string | null;
};

export type JourneyVideo = {
  id: string;
  user_id: string;
  youtube_url: string;
  video_id: string;
  title: string;
  thumbnail_url: string;
  source: 'youtube' | 'substack' | 'image' | 'note';
  storage_path: string | null;
  body: string | null;
  created_at: string;
};

export const CARD_TODO_IDS = [
  'mass',
  'sleep',
  'routine',
  'startup',
  'workout',
  'upskill',
  'career',
  'journey',
  'break',
  'gym',
  'mental',
] as const;

export type CardTodoId = (typeof CARD_TODO_IDS)[number];

export type CardTodo = {
  id: string;
  user_id: string;
  card_id: CardTodoId;
  todo_date: string;
  title: string;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
};

export type SideQuest = {
  id: string;
  user_id: string;
  title: string;
  due_date: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
};

export type MorningWorkout = {
  id: string;
  user_id: string;
  activity_date: string;
  completed: boolean;
  activity_description: string | null;
};

export type MorningRoutine = {
  id: string;
  user_id: string;
  routine_date: string;
  started_at: string;
  ended_at: string | null;
  tasks_done: number;
  tasks_total: number;
};

export type MorningRoutineTask = {
  id: string;
  routine_id: string;
  user_id: string;
  title: string;
  sort_order: number;
  completed: boolean;
  completed_at: string | null;
};

export type Workstream = 'career' | 'startup';

export type ActivityPreset = {
  id: string;
  user_id: string;
  workstream: Workstream;
  name: string;
  description: string | null;
  is_active: boolean;
};

export type Activity = {
  id: string;
  user_id: string;
  preset_id: string | null;
  workstream: Workstream;
  preset_name_snapshot: string | null;
  title: string;
  description: string | null;
  notes: string | null;
  activity_date: string;
  duration_minutes: number;
  started_at: string | null;
  ended_at: string | null;
  overlap_confirmed: boolean;
  is_milestone: boolean;
};

export type ActivityOverlap = {
  id: string;
  title: string;
  workstream: Workstream;
  started_at: string;
  ended_at: string;
};

export type Habit = {
  id: string;
  user_id: string;
  name: string;
  is_active: boolean;
};

export type HabitLogStatus = 'completed' | 'not_completed';

export type HabitLog = {
  id: string;
  user_id: string;
  habit_id: string;
  activity_date: string;
  status: HabitLogStatus;
};

export type GymAttendance = {
  id: string;
  user_id: string;
  attendance_date: string;
  attended: boolean;
  duration_minutes: number | null;
  notes: string | null;
};

export type ProgressPhoto = {
  id: string;
  user_id: string;
  storage_path: string;
  captured_at: string;
  uploaded_at: string;
  weight_kg: number | null;
  notes: string | null;
};

export type ProgressPhotoCountdown = {
  status: 'recorded' | 'not_recorded';
  latest_uploaded_at: string | null;
  next_target_at: string | null;
  timezone: string;
};

export type LifeOsModuleId =
  | 'sleep'
  | 'morning-workout'
  | 'career'
  | 'startup'
  | 'habits'
  | 'gym'
  | 'monthly-reports';

export type LifeOsModule = {
  id: LifeOsModuleId;
  label: string;
};

export type ThemeColorTokens = {
  background: string;
  surface: string;
  surfaceSelected: string;
  border: string;
  accent: string;
  accentSoft: string;
  lavender: string;
  text: string;
  textSecondary: string;
};
