import type { SideQuest } from '@lifeos/shared-types';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { localDateInTimeZone, zonedLocalInputToIso } from '@lifeos/shared-utils';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import {
  addSideQuest,
  completeSideQuest,
  deleteSideQuest,
  listSideQuests,
  setSideQuestDueDate,
} from '@/lib/side-quests';

type QuestView = 'pending' | 'done' | 'all';

type SideQuestFabProps = {
  userId: string;
  today: string;
  timeZone: string;
};

const VIEWS: { id: QuestView; label: string }[] = [
  { id: 'pending', label: 'Pending' },
  { id: 'done', label: 'Done' },
  { id: 'all', label: 'All' },
];

function formatQuestDate(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(zonedLocalInputToIso(`${value}T12:00`, timeZone)));
}

function QuestDateChip({
  value,
  timeZone,
  dueToday = false,
  onChange,
}: {
  value: string | null;
  timeZone: string;
  dueToday?: boolean;
  onChange: (nextValue: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const pickerValue = value ?? localDateInTimeZone(new Date(), timeZone);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `Due ${formatQuestDate(value, timeZone)}` : 'Assign due date'}
        onPress={() => setOpen(true)}
        style={[styles.dateChip, dueToday && styles.dateChipDueToday]}>
        <ThemedText type="small" style={dueToday ? styles.dueTodayText : styles.dateText}>
          {value ? formatQuestDate(value, timeZone) : 'Assign date'}
        </ThemedText>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={new Date(zonedLocalInputToIso(`${pickerValue}T12:00`, timeZone))}
          mode="date"
          timeZoneName={timeZone}
          presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
          themeVariant="dark"
          accentColor={colors.primary}
          onValueChange={(_event, selectedDate) => {
            setOpen(false);
            onChange(localDateInTimeZone(selectedDate, timeZone));
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

export function SideQuestFab({ userId, today, timeZone }: SideQuestFabProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [quests, setQuests] = useState<SideQuest[]>([]);
  const [draft, setDraft] = useState('');
  const [draftDate, setDraftDate] = useState(today);
  const [view, setView] = useState<QuestView>('pending');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setQuests(await listSideQuests(userId));
  }, [userId]);

  useEffect(() => {
    if (!open) {
      return;
    }

    let isMounted = true;

    const load = async () => {
      try {
        const nextQuests = await listSideQuests(userId);
        if (isMounted) {
          setQuests(nextQuests);
          setError(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load side quests.');
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [open, userId]);

  const visibleQuests = useMemo(() => {
    if (view === 'pending') {
      return quests.filter((quest) => !quest.completed);
    }
    if (view === 'done') {
      return quests.filter((quest) => quest.completed);
    }
    return quests;
  }, [quests, view]);

  const close = () => {
    if (isSaving) {
      return;
    }
    setOpen(false);
    setDraft('');
    setDraftDate(today);
    setView('pending');
    setError(null);
  };

  const persist = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await addSideQuest({
        userId,
        title: draft,
        dueDate: draftDate,
      });
      setDraft('');
      setDraftDate(today);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the side quest.');
    } finally {
      setIsSaving(false);
    }
  };

  const markComplete = async (quest: SideQuest) => {
    if (quest.completed) {
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await completeSideQuest(userId, quest.id);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not complete the side quest.');
    } finally {
      setIsSaving(false);
    }
  };

  const assignDate = async (quest: SideQuest, dueDate: string) => {
    setIsSaving(true);
    setError(null);
    try {
      await setSideQuestDueDate({
        userId,
        questId: quest.id,
        dueDate,
      });
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not assign the date.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeQuest = async (questId: string) => {
    setIsSaving(true);
    setError(null);
    try {
      await deleteSideQuest(userId, questId);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the side quest.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open side quests"
        onPress={() => {
          setError(null);
          setView('pending');
          setOpen(true);
        }}
        style={[styles.fab, { bottom: Math.max(insets.bottom, spacing.md) + spacing.sm }]}>
        <ThemedText type="smallBold" style={styles.fabPlus}>
          +
        </ThemedText>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.backdrop} onPress={close} />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm },
            ]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={styles.headerCopy}>
                <ThemedText type="subtitle" style={styles.headerTitle}>
                  Side Quests
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {visibleQuests.length} {view === 'all' ? 'quests' : view}
                </ThemedText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close side quests"
                onPress={close}
                style={styles.headerClose}>
                <ThemedText type="smallBold">Close</ThemedText>
              </Pressable>
            </View>

            <View style={styles.composer}>
              <View style={styles.addRow}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="Add Side Quest"
                  placeholderTextColor={colors.textMuted}
                  editable={!isSaving}
                  style={[styles.input, styles.flex]}
                />
                <SubmitButton
                  label="Add"
                  saving={isSaving}
                  disabled={!draft.trim()}
                  onPress={() => void persist()}
                />
              </View>
              <View style={styles.dueRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  Due date
                </ThemedText>
                <QuestDateChip value={draftDate} timeZone={timeZone} onChange={setDraftDate} />
              </View>
            </View>

            <View style={styles.segment}>
              {VIEWS.map((item) => {
                const selected = item.id === view;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setView(item.id)}
                    style={[styles.segmentItem, selected && styles.segmentItemSelected]}>
                    <ThemedText
                      type="smallBold"
                      style={{ color: selected ? colors.text : colors.textMuted }}>
                      {item.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
              nestedScrollEnabled>
              {visibleQuests.length === 0 ? (
                <View style={styles.emptyCard}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {view === 'done'
                      ? 'No completed side quests yet.'
                      : view === 'all'
                        ? 'No side quests yet.'
                        : 'No pending side quests.'}
                  </ThemedText>
                </View>
              ) : (
                visibleQuests.map((quest) => {
                  const dueToday = quest.due_date === today;
                  return (
                    <View
                      key={quest.id}
                      style={[styles.questRow, dueToday && styles.questDueToday]}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          quest.completed ? `${quest.title} completed` : `Complete ${quest.title}`
                        }
                        disabled={isSaving || quest.completed}
                        onPress={() => void markComplete(quest)}
                        style={[styles.check, quest.completed && styles.checkDone]}>
                        {quest.completed ? (
                          <ThemedText type="smallBold" style={styles.checkMark}>
                            ✓
                          </ThemedText>
                        ) : null}
                      </Pressable>
                      <View style={styles.questCopy}>
                        <ThemedText
                          type="smallBold"
                          style={quest.completed ? styles.questTitleDone : undefined}>
                          {quest.title}
                        </ThemedText>
                        <QuestDateChip
                          value={quest.due_date}
                          timeZone={timeZone}
                          dueToday={dueToday}
                          onChange={(nextDate) => void assignDate(quest, nextDate)}
                        />
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${quest.title}`}
                        disabled={isSaving}
                        onPress={() => void removeQuest(quest.id)}
                        style={styles.deleteHit}>
                        <ThemedText type="small" themeColor="lavender">
                          Delete
                        </ThemedText>
                      </Pressable>
                    </View>
                  );
                })
              )}
            </ScrollView>
            {error ? (
              <ThemedText type="small" themeColor="lavender">
                {error}
              </ThemedText>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: spacing.md,
    width: 56,
    height: 56,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  fabPlus: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 30,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 15, 26, 0.72)',
  },
  sheet: {
    height: '92%',
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headerTitle: {
    fontSize: 22,
    lineHeight: 30,
  },
  headerClose: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  composer: {
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: radii.lg,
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
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: radii.pill,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    paddingVertical: spacing.sm,
  },
  segmentItemSelected: {
    backgroundColor: colors.primary,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: spacing.sm,
    paddingBottom: spacing.xxl + spacing.xl,
    flexGrow: 1,
  },
  emptyCard: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  questDueToday: {
    borderColor: colors.error,
    borderWidth: 2,
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkMark: {
    color: colors.background,
    fontSize: 14,
    lineHeight: 16,
  },
  questCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  questTitleDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  dateChip: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  dateChipDueToday: {
    borderColor: colors.error,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  dateText: {
    color: colors.primaryLight,
  },
  dueTodayText: {
    color: colors.error,
  },
  deleteHit: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
});
