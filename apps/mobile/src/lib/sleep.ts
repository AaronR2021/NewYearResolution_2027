import type { SleepLog } from '@lifeos/shared-types';
import { localDateInTimeZone, shiftLocalDate, zonedLocalInputToIso } from '@lifeos/shared-utils';

import { supabase } from '@/lib/supabase';

const SLEEP_COLUMNS = 'id, user_id, sleep_date, bedtime_at, phone_off, wake_at';

export function sleepLogBelongsToDate(log: SleepLog, activityDate: string, timeZone: string): boolean {
  if (log.sleep_date === activityDate) {
    return true;
  }

  if (log.wake_at && localDateInTimeZone(log.wake_at, timeZone) === activityDate) {
    return true;
  }

  if (!log.wake_at && log.bedtime_at && localDateInTimeZone(log.bedtime_at, timeZone) === activityDate) {
    return true;
  }

  return false;
}

function assertWakeAfterBedtime(bedtimeAt: string | null, wakeAt: string | null) {
  if (bedtimeAt && wakeAt && Date.parse(wakeAt) <= Date.parse(bedtimeAt)) {
    throw new Error('Wake-up must be after bedtime.');
  }
}

export async function listSleepLogsForDate(userId: string, sleepDate: string): Promise<SleepLog[]> {
  const { data, error } = await supabase
    .from('sleep_logs')
    .select(SLEEP_COLUMNS)
    .eq('user_id', userId)
    .eq('sleep_date', sleepDate)
    .order('bedtime_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function listSleepLogsForOwnerDay(
  userId: string,
  activityDate: string,
  timeZone: string,
): Promise<SleepLog[]> {
  const dayStart = zonedLocalInputToIso(`${activityDate}T00:00`, timeZone);
  const nextDate = shiftLocalDate(activityDate, 1);
  const dayEnd = zonedLocalInputToIso(`${nextDate}T00:00`, timeZone);

  const { data, error } = await supabase
    .from('sleep_logs')
    .select(SLEEP_COLUMNS)
    .eq('user_id', userId)
    .or(`sleep_date.eq.${activityDate},and(wake_at.gte."${dayStart}",wake_at.lt."${dayEnd}")`)
    .order('bedtime_at', { ascending: true });

  if (error) {
    throw error;
  }

  const logs = data ?? [];
  const openLog = await getOpenSleepLog(userId);
  if (openLog && !logs.some((log) => log.id === openLog.id)) {
    logs.push(openLog);
  }

  return logs;
}

export async function deleteSleepLog(input: {
  userId: string;
  logId: string;
  activityDate: string;
  timeZone: string;
}): Promise<void> {
  const { data, error } = await supabase
    .from('sleep_logs')
    .select(SLEEP_COLUMNS)
    .eq('id', input.logId)
    .eq('user_id', input.userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error('Sleep record not found.');
  }

  if (!sleepLogBelongsToDate(data, input.activityDate, input.timeZone) && data.wake_at) {
    throw new Error('Sleep can be deleted only for the current day.');
  }

  const { error: deleteError } = await supabase
    .from('sleep_logs')
    .delete()
    .eq('id', input.logId)
    .eq('user_id', input.userId);

  if (deleteError) {
    throw deleteError;
  }
}

export async function getOpenSleepLog(userId: string): Promise<SleepLog | null> {
  const { data, error } = await supabase
    .from('sleep_logs')
    .select(SLEEP_COLUMNS)
    .eq('user_id', userId)
    .not('bedtime_at', 'is', null)
    .is('wake_at', null)
    .order('bedtime_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function saveBedtimeCheckIn(input: {
  userId: string;
  timeZone: string;
  bedtimeAt: string;
}): Promise<SleepLog> {
  const openLog = await getOpenSleepLog(input.userId);
  if (openLog) {
    throw new Error('Wake up from the current sleep before starting another.');
  }

  const sleepDate = localDateInTimeZone(input.bedtimeAt, input.timeZone);
  const { data, error } = await supabase
    .from('sleep_logs')
    .insert({
      user_id: input.userId,
      sleep_date: sleepDate,
      bedtime_at: input.bedtimeAt,
      phone_off: true,
    })
    .select(SLEEP_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save bedtime.');
  }

  return data;
}

export async function saveWakeCheckIn(input: {
  userId: string;
  wakeAt: string;
  openLog?: SleepLog | null;
}): Promise<SleepLog> {
  const target = input.openLog ?? (await getOpenSleepLog(input.userId));

  if (!target) {
    throw new Error('Record bedtime before wake-up.');
  }

  assertWakeAfterBedtime(target.bedtime_at, input.wakeAt);

  const { data, error } = await supabase
    .from('sleep_logs')
    .update({ wake_at: input.wakeAt })
    .eq('id', target.id)
    .eq('user_id', input.userId)
    .select(SLEEP_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save wake-up.');
  }

  return data;
}
