import type { SleepLog } from '@lifeos/shared-types';
import { localDateInTimeZone } from '@lifeos/shared-utils';

import { supabase } from '@/lib/supabase';

const SLEEP_COLUMNS = 'id, user_id, sleep_date, bedtime_at, phone_off, wake_at';

function assertWakeAfterBedtime(bedtimeAt: string | null, wakeAt: string | null) {
  if (bedtimeAt && wakeAt && Date.parse(wakeAt) <= Date.parse(bedtimeAt)) {
    throw new Error('Wake-up must be after bedtime.');
  }
}

export async function listSleepLogs(userId: string): Promise<SleepLog[]> {
  const { data, error } = await supabase
    .from('sleep_logs')
    .select(SLEEP_COLUMNS)
    .eq('user_id', userId)
    .order('sleep_date', { ascending: false })
    .order('bedtime_at', { ascending: false, nullsFirst: false })
    .limit(20);

  if (error) {
    throw error;
  }

  return data ?? [];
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
  sleepDate: string;
  openLog?: SleepLog | null;
}): Promise<SleepLog> {
  const target = input.openLog ?? (await getOpenSleepLog(input.userId));

  if (target) {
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

  const { data, error } = await supabase
    .from('sleep_logs')
    .insert({
      user_id: input.userId,
      sleep_date: input.sleepDate,
      wake_at: input.wakeAt,
    })
    .select(SLEEP_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save wake-up.');
  }

  return data;
}

export function findOpenSleepLog(logs: SleepLog[], wakeAt?: string): SleepLog | null {
  const openLogs = logs
    .filter((log) => log.bedtime_at && !log.wake_at)
    .sort((left, right) => Date.parse(right.bedtime_at ?? '') - Date.parse(left.bedtime_at ?? ''));

  if (!wakeAt) {
    return openLogs[0] ?? null;
  }

  return openLogs.find((log) => Date.parse(wakeAt) > Date.parse(log.bedtime_at ?? '')) ?? null;
}
