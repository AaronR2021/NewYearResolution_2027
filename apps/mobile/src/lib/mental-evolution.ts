import type { MentalEvolutionDay, MentalEvolutionTask } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

const DAY_COLUMNS = 'id, user_id, task_date, tasks_done, tasks_total';
const TASK_COLUMNS = 'id, day_id, user_id, title, sort_order, completed, completed_at';

const PROGRAM_START = '2026-12-26';
const FIRST_PHASE_END = '2027-01-31';
const SECOND_PHASE_END = '2027-03-31';
const PROGRAM_END = '2027-12-31';

const MONTHLY_SKILLS: Record<number, string> = {
  4: 'art of communication',
  5: 'art of negotiation',
  6: 'art of flirting',
  7: 'art of sex',
  8: 'art of emotional connection',
  9: 'art of engaging story telling',
  10: 'art of landing jokes',
  11: 'art of Remote Viewing',
  12: 'art of intuition',
};

export function mentalEvolutionTasksForDate(activityDate: string): string[] | null {
  if (activityDate < PROGRAM_START || activityDate > PROGRAM_END) {
    return null;
  }

  if (activityDate <= FIRST_PHASE_END) {
    return ['focusing on breathing (10min)', 'art of active listening'];
  }

  if (activityDate <= SECOND_PHASE_END) {
    return ['focusing on breathing (15min)', 'art of improving working memory'];
  }

  const month = Number(activityDate.slice(5, 7));
  const skill = MONTHLY_SKILLS[month];
  if (!skill) {
    return null;
  }

  const breathingMinutes = 15 + (month - 3) * 2;
  return [`focusing on breathing (${breathingMinutes}min)`, skill];
}

export async function getMentalEvolutionDay(
  userId: string,
  taskDate: string,
): Promise<MentalEvolutionDay | null> {
  const { data, error } = await supabase
    .from('mental_evolution_days')
    .select(DAY_COLUMNS)
    .eq('user_id', userId)
    .eq('task_date', taskDate)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function listMentalEvolutionTasks(
  userId: string,
  dayId: string,
): Promise<MentalEvolutionTask[]> {
  const { data, error } = await supabase
    .from('mental_evolution_tasks')
    .select(TASK_COLUMNS)
    .eq('user_id', userId)
    .eq('day_id', dayId)
    .order('sort_order', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function ensureMentalEvolutionDay(
  userId: string,
  taskDate: string,
): Promise<MentalEvolutionDay | null> {
  const titles = mentalEvolutionTasksForDate(taskDate);
  if (!titles) {
    return null;
  }

  const existing = await getMentalEvolutionDay(userId, taskDate);
  if (existing) {
    await ensureMentalEvolutionTasks(userId, existing.id, titles);
    return (await getMentalEvolutionDay(userId, taskDate)) ?? existing;
  }

  const { data, error } = await supabase
    .from('mental_evolution_days')
    .insert({
      user_id: userId,
      task_date: taskDate,
      tasks_done: 0,
      tasks_total: titles.length,
    })
    .select(DAY_COLUMNS)
    .single();

  if (error) {
    const raced = await getMentalEvolutionDay(userId, taskDate);
    if (raced) {
      await ensureMentalEvolutionTasks(userId, raced.id, titles);
      return (await getMentalEvolutionDay(userId, taskDate)) ?? raced;
    }
    throw error;
  }

  if (!data) {
    throw new Error('Could not load Mental Evolution.');
  }

  await ensureMentalEvolutionTasks(userId, data.id, titles);
  return (await getMentalEvolutionDay(userId, taskDate)) ?? data;
}

async function ensureMentalEvolutionTasks(
  userId: string,
  dayId: string,
  titles: string[],
): Promise<void> {
  const existingTasks = await listMentalEvolutionTasks(userId, dayId);
  if (existingTasks.length > 0) {
    return;
  }

  const { error } = await supabase.from('mental_evolution_tasks').insert(
    titles.map((title, index) => ({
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

export async function setMentalEvolutionTaskCompleted(input: {
  userId: string;
  taskId: string;
  completed: boolean;
}): Promise<void> {
  const { error } = await supabase
    .from('mental_evolution_tasks')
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
