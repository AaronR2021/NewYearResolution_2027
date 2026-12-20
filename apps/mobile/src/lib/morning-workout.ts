import type { MorningWorkout, RecordStatus } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

const WORKOUT_COLUMNS = 'id, user_id, activity_date, completed, activity_description';

export function workoutStatus(workout: MorningWorkout | null): RecordStatus {
  if (!workout) {
    return 'not_recorded';
  }

  return workout.completed ? 'completed' : 'not_completed';
}

export async function listMorningWorkouts(userId: string): Promise<MorningWorkout[]> {
  const { data, error } = await supabase
    .from('morning_workouts')
    .select(WORKOUT_COLUMNS)
    .eq('user_id', userId)
    .order('activity_date', { ascending: false })
    .limit(14);

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getMorningWorkout(
  userId: string,
  activityDate: string,
): Promise<MorningWorkout | null> {
  const { data, error } = await supabase
    .from('morning_workouts')
    .select(WORKOUT_COLUMNS)
    .eq('user_id', userId)
    .eq('activity_date', activityDate)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function saveMorningWorkout(input: {
  userId: string;
  activityDate: string;
  status: RecordStatus;
  description: string;
}): Promise<MorningWorkout | null> {
  const description = input.description.trim();

  if (input.status === 'not_recorded') {
    const { error } = await supabase
      .from('morning_workouts')
      .delete()
      .eq('user_id', input.userId)
      .eq('activity_date', input.activityDate);

    if (error) {
      throw error;
    }

    return null;
  }

  const { data, error } = await supabase
    .from('morning_workouts')
    .upsert(
      {
        user_id: input.userId,
        activity_date: input.activityDate,
        completed: input.status === 'completed',
        activity_description: description.length > 0 ? description : null,
      },
      { onConflict: 'user_id,activity_date' },
    )
    .select(WORKOUT_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save the morning workout.');
  }

  return data;
}
