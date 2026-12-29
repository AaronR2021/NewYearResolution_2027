import type { MorningRoutine, MorningRoutineTask, SleepLog } from '@lifeos/shared-types';
import { localDateInTimeZone } from '@lifeos/shared-utils';

import { supabase } from '@/lib/supabase';

export const MORNING_ROUTINE_TASKS = [
  'Brush teeth and freshen up',
  'Drink warm tea',
  'Bath',
] as const;

export function isMorningRoutineDone(routine: MorningRoutine | null): boolean {
  return Boolean(
    routine?.ended_at &&
      routine.tasks_total === MORNING_ROUTINE_TASKS.length &&
      routine.tasks_done === routine.tasks_total,
  );
}

const ROUTINE_COLUMNS =
  'id, user_id, routine_date, started_at, ended_at, tasks_done, tasks_total';
const TASK_COLUMNS = 'id, routine_id, user_id, title, sort_order, completed, completed_at';

export async function getMorningRoutine(
  userId: string,
  routineDate: string,
): Promise<MorningRoutine | null> {
  const { data, error } = await supabase
    .from('morning_routines')
    .select(ROUTINE_COLUMNS)
    .eq('user_id', userId)
    .eq('routine_date', routineDate)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function listMorningRoutineTasks(
  userId: string,
  routineId: string,
): Promise<MorningRoutineTask[]> {
  const { data, error } = await supabase
    .from('morning_routine_tasks')
    .select(TASK_COLUMNS)
    .eq('user_id', userId)
    .eq('routine_id', routineId)
    .order('sort_order', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function findWakeAtForDate(
  userId: string,
  timeZone: string,
  routineDate: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('sleep_logs')
    .select('id, user_id, sleep_date, bedtime_at, phone_off, wake_at')
    .eq('user_id', userId)
    .not('wake_at', 'is', null)
    .order('wake_at', { ascending: false })
    .limit(30);

  if (error) {
    throw error;
  }

  const match = ((data ?? []) as SleepLog[]).find(
    (log) => log.wake_at && localDateInTimeZone(log.wake_at, timeZone) === routineDate,
  );

  return match?.wake_at ?? null;
}

export async function startMorningRoutine(input: {
  userId: string;
  timeZone: string;
  startedAt: string;
}): Promise<MorningRoutine> {
  const routineDate = localDateInTimeZone(input.startedAt, input.timeZone);
  const existing = await getMorningRoutine(input.userId, routineDate);
  if (existing) {
    await ensureMorningRoutineTasks(input.userId, existing.id);
    return (await getMorningRoutine(input.userId, routineDate)) ?? existing;
  }

  const { data, error } = await supabase
    .from('morning_routines')
    .insert({
      user_id: input.userId,
      routine_date: routineDate,
      started_at: input.startedAt,
      tasks_done: 0,
      tasks_total: MORNING_ROUTINE_TASKS.length,
    })
    .select(ROUTINE_COLUMNS)
    .single();

  if (error) {
    const raced = await getMorningRoutine(input.userId, routineDate);
    if (raced) {
      return raced;
    }
    throw error;
  }

  if (!data) {
    throw new Error('Could not start the morning routine.');
  }

  await ensureMorningRoutineTasks(input.userId, data.id);

  return (await getMorningRoutine(input.userId, routineDate)) ?? data;
}

export async function syncMorningRoutineTaskTitles(userId: string, routineId: string): Promise<void> {
  const existingTasks = await listMorningRoutineTasks(userId, routineId);
  const teaTask = existingTasks.find((task) => task.title === 'Drink warm tea with ginger');
  if (!teaTask) {
    return;
  }

  const { error } = await supabase
    .from('morning_routine_tasks')
    .update({ title: 'Drink warm tea' })
    .eq('id', teaTask.id)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}

async function ensureMorningRoutineTasks(userId: string, routineId: string): Promise<void> {
  const existingTasks = await listMorningRoutineTasks(userId, routineId);
  if (existingTasks.length > 0) {
    await syncMorningRoutineTaskTitles(userId, routineId);
    return;
  }

  const { error: taskError } = await supabase.from('morning_routine_tasks').insert(
    MORNING_ROUTINE_TASKS.map((title, index) => ({
      routine_id: routineId,
      user_id: userId,
      title,
      sort_order: index + 1,
      completed: false,
    })),
  );

  if (taskError) {
    throw taskError;
  }
}

export async function setMorningRoutineTaskCompleted(input: {
  userId: string;
  taskId: string;
  completed: boolean;
}): Promise<void> {
  const { error } = await supabase
    .from('morning_routine_tasks')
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

export async function endMorningRoutine(input: {
  userId: string;
  routine: MorningRoutine;
  endedAt: string;
}): Promise<MorningRoutine> {
  if (input.routine.ended_at) {
    return input.routine;
  }

  if (Date.parse(input.endedAt) <= Date.parse(input.routine.started_at)) {
    throw new Error('Morning routine end must be after the start.');
  }

  const { data, error } = await supabase
    .from('morning_routines')
    .update({ ended_at: input.endedAt })
    .eq('id', input.routine.id)
    .eq('user_id', input.userId)
    .select(ROUTINE_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not end the morning routine.');
  }

  return data;
}
