import type { SideQuest } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

const QUEST_COLUMNS = 'id, user_id, title, due_date, completed, completed_at, created_at';

export async function listSideQuests(userId: string): Promise<SideQuest[]> {
  const { data, error } = await supabase
    .from('side_quests')
    .select(QUEST_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function addSideQuest(input: {
  userId: string;
  title: string;
  dueDate: string | null;
}): Promise<SideQuest> {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Enter a side quest.');
  }
  if (title.length > 200) {
    throw new Error('Side quest must be 200 characters or fewer.');
  }

  const { data, error } = await supabase
    .from('side_quests')
    .insert({
      user_id: input.userId,
      title,
      due_date: input.dueDate,
    })
    .select(QUEST_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save the side quest.');
  }

  return data;
}

export async function setSideQuestDueDate(input: {
  userId: string;
  questId: string;
  dueDate: string | null;
}): Promise<void> {
  const { error } = await supabase
    .from('side_quests')
    .update({ due_date: input.dueDate })
    .eq('user_id', input.userId)
    .eq('id', input.questId);

  if (error) {
    throw error;
  }
}

export async function completeSideQuest(userId: string, questId: string): Promise<void> {
  const { error } = await supabase
    .from('side_quests')
    .update({
      completed: true,
      completed_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('id', questId);

  if (error) {
    throw error;
  }
}

export async function deleteSideQuest(userId: string, questId: string): Promise<void> {
  const { error } = await supabase
    .from('side_quests')
    .delete()
    .eq('user_id', userId)
    .eq('id', questId);

  if (error) {
    throw error;
  }
}
