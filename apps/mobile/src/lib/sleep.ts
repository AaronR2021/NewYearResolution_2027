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
    .limit(14);

  if (error) {
    throw error;
  }

  return data ?? [];
}

async function getSleepLogByDate(userId: string, sleepDate: string): Promise<SleepLog | null> {
  const { data, error } = await supabase
    .from('sleep_logs')
    .select(SLEEP_COLUMNS)
    .eq('user_id', userId)
    .eq('sleep_date', sleepDate)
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
  existingId?: string;
}): Promise<SleepLog> {
  const sleepDate = localDateInTimeZone(input.bedtimeAt, input.timeZone);
  const existingByDate = await getSleepLogByDate(input.userId, sleepDate);

  if (existingByDate && input.existingId && existingByDate.id !== input.existingId) {
    throw new Error('A sleep record already exists for that night.');
  }

  if (input.existingId) {
    const { data: current, error: currentError } = await supabase
      .from('sleep_logs')
      .select(SLEEP_COLUMNS)
      .eq('id', input.existingId)
      .eq('user_id', input.userId)
      .single();

    if (currentError || !current) {
      throw currentError ?? new Error('Could not load the sleep record.');
    }

    assertWakeAfterBedtime(input.bedtimeAt, current.wake_at);

    const { data, error } = await supabase
      .from('sleep_logs')
      .update({
        sleep_date: sleepDate,
        bedtime_at: input.bedtimeAt,
        phone_off: true,
      })
      .eq('id', input.existingId)
      .eq('user_id', input.userId)
      .select(SLEEP_COLUMNS)
      .single();

    if (error || !data) {
      throw error ?? new Error('Could not update bedtime.');
    }
    return data;
  }

  if (existingByDate) {
    assertWakeAfterBedtime(input.bedtimeAt, existingByDate.wake_at);

    const { data, error } = await supabase
      .from('sleep_logs')
      .update({
        bedtime_at: input.bedtimeAt,
        phone_off: true,
      })
      .eq('id', existingByDate.id)
      .eq('user_id', input.userId)
      .select(SLEEP_COLUMNS)
      .single();

    if (error || !data) {
      throw error ?? new Error('Could not save bedtime.');
    }
    return data;
  }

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
  const target = input.openLog ?? (await getSleepLogByDate(input.userId, input.sleepDate));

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
