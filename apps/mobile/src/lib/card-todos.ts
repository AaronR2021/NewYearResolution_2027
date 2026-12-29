import type { CardTodo, CardTodoId } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

const TODO_COLUMNS = 'id, user_id, card_id, todo_date, title, completed, completed_at, created_at';

export async function listCardTodos(userId: string, todoDate: string): Promise<CardTodo[]> {
  const { data, error } = await supabase
    .from('card_todos')
    .select(TODO_COLUMNS)
    .eq('user_id', userId)
    .eq('todo_date', todoDate)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function addCardTodo(input: {
  userId: string;
  cardId: CardTodoId;
  todoDate: string;
  title: string;
}): Promise<CardTodo> {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Enter a todo.');
  }

  const { data, error } = await supabase
    .from('card_todos')
    .insert({
      user_id: input.userId,
      card_id: input.cardId,
      todo_date: input.todoDate,
      title,
    })
    .select(TODO_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save the todo.');
  }

  return data;
}

export async function deleteCardTodo(userId: string, todoId: string): Promise<void> {
  const { error } = await supabase
    .from('card_todos')
    .delete()
    .eq('user_id', userId)
    .eq('id', todoId);

  if (error) {
    throw error;
  }
}

export async function setCardTodoCompleted(input: {
  userId: string;
  todoId: string;
  completed: boolean;
}): Promise<void> {
  const { error } = await supabase
    .from('card_todos')
    .update({
      completed: input.completed,
      completed_at: input.completed ? new Date().toISOString() : null,
    })
    .eq('user_id', input.userId)
    .eq('id', input.todoId);

  if (error) {
    throw error;
  }
}
