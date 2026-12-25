import type { UpskillDay, UpskillTask } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

export const UPSKILL_INTERVIEW_TASK = 'Interview question';

export const UPSKILL_ROTATING_TASKS = [
  'Guestimate',
  'Root cause analysis',
  'Product design',
  'Metric',
] as const;

const DAY_COLUMNS = 'id, user_id, task_date, tasks_done, tasks_total';
const TASK_COLUMNS = 'id, day_id, user_id, title, sort_order, completed, completed_at';

export function upskillTasksForDate(activityDate: string): [string, string, string] {
  const dayNumber = Math.floor(Date.parse(`${activityDate}T00:00:00Z`) / 86_400_000);
  const offset = ((dayNumber % UPSKILL_ROTATING_TASKS.length) + UPSKILL_ROTATING_TASKS.length)
    % UPSKILL_ROTATING_TASKS.length;

  return [
    UPSKILL_INTERVIEW_TASK,
    UPSKILL_ROTATING_TASKS[offset],
    UPSKILL_ROTATING_TASKS[(offset + 1) % UPSKILL_ROTATING_TASKS.length],
  ];
}

export async function getUpskillDay(userId: string, taskDate: string): Promise<UpskillDay | null> {
  const { data, error } = await supabase
    .from('upskill_days')
    .select(DAY_COLUMNS)
    .eq('user_id', userId)
    .eq('task_date', taskDate)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function listUpskillTasks(userId: string, dayId: string): Promise<UpskillTask[]> {
  const { data, error } = await supabase
    .from('upskill_tasks')
    .select(TASK_COLUMNS)
    .eq('user_id', userId)
    .eq('day_id', dayId)
    .order('sort_order', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function ensureUpskillDay(userId: string, taskDate: string): Promise<UpskillDay> {
  const existing = await getUpskillDay(userId, taskDate);
  if (existing) {
    await ensureUpskillTasks(userId, existing.id, taskDate);
    return (await getUpskillDay(userId, taskDate)) ?? existing;
  }

  const { data, error } = await supabase
    .from('upskill_days')
    .insert({
      user_id: userId,
      task_date: taskDate,
      tasks_done: 0,
      tasks_total: 3,
    })
    .select(DAY_COLUMNS)
    .single();

  if (error) {
    const raced = await getUpskillDay(userId, taskDate);
    if (raced) {
      await ensureUpskillTasks(userId, raced.id, taskDate);
      return (await getUpskillDay(userId, taskDate)) ?? raced;
    }
    throw error;
  }

  if (!data) {
    throw new Error('Could not load upskill tasks.');
  }

  await ensureUpskillTasks(userId, data.id, taskDate);
  return (await getUpskillDay(userId, taskDate)) ?? data;
}

async function ensureUpskillTasks(userId: string, dayId: string, taskDate: string): Promise<void> {
  const existingTasks = await listUpskillTasks(userId, dayId);
  if (existingTasks.length > 0) {
    return;
  }

  const { error } = await supabase.from('upskill_tasks').insert(
    upskillTasksForDate(taskDate).map((title, index) => ({
      day_id: dayId,
      user_id: userId,
      title,
      sort_order: index + 1,
      completed: false,
    })),
  );

  if (error) {
    throw error;
  }
}

export async function setUpskillTaskCompleted(input: {
  userId: string;
  taskId: string;
  completed: boolean;
}): Promise<void> {
  const { error } = await supabase
    .from('upskill_tasks')
    .update({
      completed: input.completed,
      completed_at: input.completed ? new Date().toISOString() : null,
    })
    .eq('id', input.taskId)
    .eq('user_id', input.userId);

  if (error) {
    throw error;
  }
}
