import type { CardTodo, CardTodoId } from '@lifeos/shared-types';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { addCardTodo, deleteCardTodo, listCardTodos, setCardTodoCompleted } from '@/lib/card-todos';

type CardTodosContextValue = {
  todosFor: (cardId: CardTodoId) => CardTodo[];
  addTodo: (cardId: CardTodoId, title: string) => Promise<void>;
  deleteTodo: (todoId: string) => Promise<void>;
  setCompleted: (todoId: string, completed: boolean) => Promise<void>;
};

const CardTodosContext = createContext<CardTodosContextValue | null>(null);

type CardTodosProviderProps = {
  userId: string;
  activityDate: string;
  children: ReactNode;
};

export function CardTodosProvider({ userId, activityDate, children }: CardTodosProviderProps) {
  const [todos, setTodos] = useState<CardTodo[]>([]);

  const refresh = useCallback(async () => {
    setTodos(await listCardTodos(userId, activityDate));
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const nextTodos = await listCardTodos(userId, activityDate);
        if (isMounted) {
          setTodos(nextTodos);
        }
      } catch {
        if (isMounted) {
          setTodos([]);
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [activityDate, userId]);

  const value = useMemo<CardTodosContextValue>(
    () => ({
      todosFor: (cardId) => todos.filter((todo) => todo.card_id === cardId),
      addTodo: async (cardId, title) => {
        await addCardTodo({
          userId,
          cardId,
          todoDate: activityDate,
          title,
        });
        await refresh();
      },
      deleteTodo: async (todoId) => {
        await deleteCardTodo(userId, todoId);
        await refresh();
      },
      setCompleted: async (todoId, completed) => {
        await setCardTodoCompleted({
          userId,
          todoId,
          completed,
        });
        await refresh();
      },
    }),
    [activityDate, refresh, todos, userId],
  );

  return <CardTodosContext.Provider value={value}>{children}</CardTodosContext.Provider>;
}

export function useCardTodos(): CardTodosContextValue | null {
  return useContext(CardTodosContext);
}
