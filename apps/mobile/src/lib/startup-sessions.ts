import type { StartupSession } from '@lifeos/shared-types';
import { localDateInTimeZone } from '@lifeos/shared-utils';

import { supabase } from '@/lib/supabase';

const SESSION_COLUMNS = 'id, user_id, session_date, started_at, ended_at';

export async function listStartupSessions(
  userId: string,
  sessionDate: string,
): Promise<StartupSession[]> {
  const { data, error } = await supabase
    .from('startup_sessions')
    .select(SESSION_COLUMNS)
    .eq('user_id', userId)
    .eq('session_date', sessionDate)
    .order('started_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getOpenStartupSession(userId: string): Promise<StartupSession | null> {
  const { data, error } = await supabase
    .from('startup_sessions')
    .select(SESSION_COLUMNS)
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

export async function startStartupSession(input: {
  userId: string;
  timeZone: string;
  startedAt: string;
}): Promise<StartupSession> {
  const openSession = await getOpenStartupSession(input.userId);
  if (openSession) {
    return openSession;
  }

  const { data, error } = await supabase
    .from('startup_sessions')
    .insert({
      user_id: input.userId,
      session_date: localDateInTimeZone(input.startedAt, input.timeZone),
      started_at: input.startedAt,
    })
    .select(SESSION_COLUMNS)
    .single();

  if (error) {
    const raced = await getOpenStartupSession(input.userId);
    if (raced) {
      return raced;
    }
    throw error;
  }

  if (!data) {
    throw new Error('Could not start startup time.');
  }

  return data;
}

export async function endStartupSession(input: {
  userId: string;
  endedAt: string;
  openSession?: StartupSession | null;
}): Promise<StartupSession> {
  const target = input.openSession ?? (await getOpenStartupSession(input.userId));
  if (!target) {
    throw new Error('Start startup time before ending it.');
  }

  if (Date.parse(input.endedAt) <= Date.parse(target.started_at)) {
    throw new Error('Startup end must be after the start.');
  }

  const { data, error } = await supabase
    .from('startup_sessions')
    .update({ ended_at: input.endedAt })
    .eq('id', target.id)
    .eq('user_id', input.userId)
    .select(SESSION_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not end startup time.');
  }

  return data;
}

export async function deleteStartupSession(input: {
  userId: string;
  sessionId: string;
  sessionDate: string;
}): Promise<void> {
  const { data, error } = await supabase
    .from('startup_sessions')
    .select(SESSION_COLUMNS)
    .eq('id', input.sessionId)
    .eq('user_id', input.userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error('Startup session not found.');
  }

  if (data.session_date !== input.sessionDate) {
    throw new Error('Startup time can be deleted only for the current day.');
  }

  const { error: deleteError } = await supabase
    .from('startup_sessions')
    .delete()
    .eq('id', input.sessionId)
    .eq('user_id', input.userId);

  if (deleteError) {
    throw deleteError;
  }
}
