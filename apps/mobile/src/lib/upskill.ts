import type { UpskillLog } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

const LOG_COLUMNS = 'id, user_id, log_date, description';

export async function listUpskillLogsForDate(
  userId: string,
  logDate: string,
): Promise<UpskillLog[]> {
  const { data, error } = await supabase
    .from('upskill_logs')
    .select(LOG_COLUMNS)
    .eq('user_id', userId)
    .eq('log_date', logDate)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function saveUpskillLog(input: {
  userId: string;
  logDate: string;
  description: string;
}): Promise<UpskillLog> {
  const description = input.description.trim();
  if (!description) {
    throw new Error('Enter a description.');
  }

  const { data, error } = await supabase
    .from('upskill_logs')
    .insert({
      user_id: input.userId,
      log_date: input.logDate,
      description,
    })
    .select(LOG_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save the upskill log.');
  }

  return data;
}

export async function deleteUpskillLog(userId: string, logId: string): Promise<void> {
  const { error } = await supabase
    .from('upskill_logs')
    .delete()
    .eq('user_id', userId)
    .eq('id', logId);

  if (error) {
    throw error;
  }
}
