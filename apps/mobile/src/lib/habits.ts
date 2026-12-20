import type { Habit, HabitLog, RecordStatus } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

const HABIT_COLUMNS = 'id, user_id, name, is_active';
const HABIT_LOG_COLUMNS = 'id, user_id, habit_id, activity_date, status';

export async function listActiveHabits(userId: string): Promise<Habit[]> {
  const { data, error } = await supabase
    .from('habits')
    .select(HABIT_COLUMNS)
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function listHabitLogs(userId: string, activityDate: string): Promise<HabitLog[]> {
  const { data, error } = await supabase
    .from('habit_logs')
    .select(HABIT_LOG_COLUMNS)
    .eq('user_id', userId)
    .eq('activity_date', activityDate);

  if (error) {
    throw error;
  }

  return data ?? [];
}

export function habitStatus(log: HabitLog | undefined): RecordStatus {
  return log?.status ?? 'not_recorded';
}

export async function saveHabitStatus(input: {
  userId: string;
  habitId: string;
  activityDate: string;
  status: RecordStatus;
}): Promise<void> {
  if (input.status === 'not_recorded') {
    const { error } = await supabase
      .from('habit_logs')
      .delete()
      .eq('user_id', input.userId)
      .eq('habit_id', input.habitId)
      .eq('activity_date', input.activityDate);

    if (error) {
      throw error;
    }
    return;
  }

  const { error } = await supabase.from('habit_logs').upsert(
    {
      user_id: input.userId,
      habit_id: input.habitId,
      activity_date: input.activityDate,
      status: input.status,
    },
    { onConflict: 'habit_id,activity_date' },
  );

  if (error) {
    throw error;
  }
}
