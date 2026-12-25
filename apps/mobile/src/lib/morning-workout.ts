import type { MorningWorkout } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

const WORKOUT_COLUMNS = 'id, user_id, activity_date, completed, activity_description';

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

export async function listMorningWorkoutsForDate(
  userId: string,
  activityDate: string,
): Promise<MorningWorkout[]> {
  const { data, error } = await supabase
    .from('morning_workouts')
    .select(WORKOUT_COLUMNS)
    .eq('user_id', userId)
    .eq('activity_date', activityDate)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function saveMorningWorkout(input: {
  userId: string;
  activityDate: string;
  description: string;
}): Promise<MorningWorkout> {
  const description = input.description.trim();
  if (!description) {
    throw new Error('Enter a description.');
  }

  const { data, error } = await supabase
    .from('morning_workouts')
    .insert({
      user_id: input.userId,
      activity_date: input.activityDate,
      completed: true,
      activity_description: description,
    })
    .select(WORKOUT_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save the home workout.');
  }

  return data;
}

export async function deleteMorningWorkout(userId: string, workoutId: string): Promise<void> {
  const { error } = await supabase
    .from('morning_workouts')
    .delete()
    .eq('user_id', userId)
    .eq('id', workoutId);

  if (error) {
    throw error;
  }
}
