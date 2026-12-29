import type { CardTodo, CardTodoId } from '@lifeos/shared-types';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { useCardTodos } from '@/providers/card-todos-provider';

type CardTodoActionsProps = {
  cardId: CardTodoId;
  cardTitle: string;
};

function todoBorderColor(todos: CardTodo[]): string | undefined {
  if (todos.length === 0) {
    return undefined;
  }

  return todos.every((todo) => todo.completed) ? colors.success : colors.warning;
}

function EyeIcon() {
  return (
    <View style={styles.eyeIcon}>
      <View style={styles.eyePupil} />
    </View>
  );
}

export function CardTodoActions({ cardId, cardTitle }: CardTodoActionsProps) {
  const cardTodos = useCardTodos();
  const [addOpen, setAddOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  if (!cardTodos) {
    return null;
  }

  const todos = cardTodos.todosFor(cardId);
  const borderColor = todoBorderColor(todos);

  const closeAdd = () => {
    setAddOpen(false);
    setDraft('');
    setError(null);
    setSavedMessage(null);
  };

  const closeList = () => {
    setListOpen(false);
    setError(null);
  };

  const saveTodo = async () => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await cardTodos.addTodo(cardId, draft);
      setDraft('');
      setSavedMessage('Todo added.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the todo.');
    } finally {
      setIsSaving(false);
    }
  };

  const markDone = async (todo: CardTodo) => {
    if (todo.completed) {
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await cardTodos.setCompleted(todo.id, true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the todo.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeTodo = async (todoId: string) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await cardTodos.deleteTodo(todoId);
      setSavedMessage('Todo deleted.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the todo.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderTodoList = () =>
    todos.length === 0 ? (
      <ThemedText type="small" themeColor="textSecondary">
        No todos for this card today.
      </ThemedText>
    ) : (
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {todos.map((todo) => (
          <View key={todo.id} style={styles.taskRow}>
            <Pressable
              disabled={isSaving || todo.completed}
              onPress={() => void markDone(todo)}
              style={styles.taskMain}>
              <View style={[styles.checkbox, todo.completed && styles.checkboxChecked]}>
                {todo.completed ? (
                  <ThemedText type="smallBold" style={styles.checkmark}>
                    ✓
                  </ThemedText>
                ) : null}
              </View>
              <ThemedText type="smallBold" style={styles.taskTitle}>
                {todo.title}
              </ThemedText>
            </Pressable>
            <Pressable disabled={isSaving} onPress={() => void removeTodo(todo.id)}>
              <ThemedText type="small" themeColor="lavender">
                Delete
              </ThemedText>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    );

  return (
    <>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${cardTitle} todos`}
          onPress={() => {
            setError(null);
            setListOpen(true);
          }}
          style={[
            styles.iconButton,
            borderColor ? { borderColor, borderWidth: 2 } : styles.eyeEmpty,
          ]}>
          <EyeIcon />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${cardTitle} todo`}
          onPress={() => {
            setError(null);
            setSavedMessage(null);
            setAddOpen(true);
          }}
          style={styles.iconButton}>
          <ThemedText type="smallBold" style={styles.plus}>
            +
          </ThemedText>
        </Pressable>
      </View>

      <Modal visible={addOpen} transparent animationType="fade" onRequestClose={closeAdd}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.backdrop} onPress={closeAdd} />
          <View style={styles.sheet}>
            <ThemedText type="smallBold">{cardTitle}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              What tasks have you planned for this card today?
            </ThemedText>
            <View style={styles.addRow}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Add a todo"
                placeholderTextColor={colors.textMuted}
                editable={!isSaving}
                style={[styles.input, styles.flex]}
              />
              <SubmitButton
                label="Add"
                saving={isSaving}
                disabled={!draft.trim()}
                onPress={() => void saveTodo()}
              />
            </View>
            {renderTodoList()}
            {savedMessage ? (
              <ThemedText type="small" themeColor="lavender">
                {savedMessage}
              </ThemedText>
            ) : null}
            {error ? (
              <ThemedText type="small" themeColor="lavender">
                {error}
              </ThemedText>
            ) : null}
            <Pressable onPress={closeAdd} style={styles.closeButton}>
              <ThemedText type="smallBold">Done</ThemedText>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={listOpen} transparent animationType="fade" onRequestClose={closeList}>
        <View style={styles.modalRoot}>
          <Pressable style={styles.backdrop} onPress={closeList} />
          <View style={styles.sheet}>
            <ThemedText type="smallBold">{cardTitle} todos</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Tap a checkbox to mark it done. Delete removes that todo.
            </ThemedText>
            {renderTodoList()}
            {error ? (
              <ThemedText type="small" themeColor="lavender">
                {error}
              </ThemedText>
            ) : null}
            <Pressable onPress={closeList} style={styles.closeButton}>
              <ThemedText type="smallBold">Close</ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.88)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  eyeEmpty: {
    borderWidth: 0,
  },
  plus: {
    color: colors.primaryLight,
    fontSize: 22,
    lineHeight: 24,
  },
  eyeIcon: {
    width: 18,
    height: 12,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyePupil: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primaryLight,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.md,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 15, 26, 0.72)',
  },
  sheet: {
    gap: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  input: {
    color: colors.text,
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    minHeight: 44,
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    minHeight: 44,
  },
  list: {
    maxHeight: 280,
  },
  listContent: {
    gap: spacing.sm,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  taskMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxChecked: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  checkmark: {
    color: colors.text,
    lineHeight: 18,
  },
  taskTitle: {
    flex: 1,
  },
});
