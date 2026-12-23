import type { BreakLog } from '@lifeos/shared-types';
import { localDateInTimeZone } from '@lifeos/shared-utils';

import { supabase } from '@/lib/supabase';

const BREAK_COLUMNS = 'id, user_id, break_date, started_at, ended_at, reason';

export async function listBreakLogs(userId: string, breakDate: string): Promise<BreakLog[]> {
  const { data, error } = await supabase
    .from('breaks')
    .select(BREAK_COLUMNS)
    .eq('user_id', userId)
    .eq('break_date', breakDate)
    .order('started_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getOpenBreak(userId: string): Promise<BreakLog | null> {
  const { data, error } = await supabase
    .from('breaks')
    .select(BREAK_COLUMNS)
    .eq('user_id', userId)
    .is('ended_at', null)
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function startBreak(input: {
  userId: string;
  timeZone: string;
  startedAt: string;
  reason: string;
}): Promise<BreakLog> {
  const openBreak = await getOpenBreak(input.userId);
  if (openBreak) {
    throw new Error('End the current break before starting another.');
  }

  const reason = input.reason.trim();
  const { data, error } = await supabase
    .from('breaks')
    .insert({
      user_id: input.userId,
      break_date: localDateInTimeZone(input.startedAt, input.timeZone),
      started_at: input.startedAt,
      reason: reason.length > 0 ? reason : null,
    })
    .select(BREAK_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not start the break.');
  }

  return data;
}

export async function endBreak(input: {
  userId: string;
  endedAt: string;
  reason: string;
  openBreak?: BreakLog | null;
}): Promise<BreakLog> {
  const target = input.openBreak ?? (await getOpenBreak(input.userId));
  if (!target) {
    throw new Error('Start a break before ending one.');
  }

  if (Date.parse(input.endedAt) <= Date.parse(target.started_at)) {
    throw new Error('Break end must be after the start.');
  }

  const reason = input.reason.trim() || target.reason;
  const { data, error } = await supabase
    .from('breaks')
    .update({
      ended_at: input.endedAt,
      reason,
    })
    .eq('id', target.id)
    .eq('user_id', input.userId)
    .select(BREAK_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not end the break.');
  }

  return data;
}
