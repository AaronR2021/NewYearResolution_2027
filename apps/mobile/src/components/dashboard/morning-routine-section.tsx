import type { MorningRoutine, MorningRoutineTask } from '@lifeos/shared-types';
import { formatSleepDuration, localDateInTimeZone, sleepDurationMinutes } from '@lifeos/shared-utils';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import {
  endMorningRoutine,
  findWakeAtForDate,
  getMorningRoutine,
  listMorningRoutineTasks,
  setMorningRoutineTaskCompleted,
  startMorningRoutine,
  syncMorningRoutineTaskTitles,
} from '@/lib/morning-routine';

type MorningRoutineSectionProps = {
  userId: string;
  timeZone: string;
  activityDate: string;
  refreshKey: number;
  onEnded?: () => void;
  onChanged?: () => void;
};

export function MorningRoutineSection({
  userId,
  timeZone,
  activityDate,
  refreshKey,
  onEnded,
  onChanged,
}: MorningRoutineSectionProps) {
  const [routine, setRoutine] = useState<MorningRoutine | null>(null);
  const [tasks, setTasks] = useState<MorningRoutineTask[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const durationMinutes = routine
    ? sleepDurationMinutes(routine.started_at, routine.ended_at)
    : null;

  const refresh = useCallback(async () => {
    let nextRoutine = await getMorningRoutine(userId, activityDate);
    const today = localDateInTimeZone(new Date(), timeZone);
    if (!nextRoutine && activityDate === today) {
      const wakeAt = await findWakeAtForDate(userId, timeZone, activityDate);
      if (wakeAt) {
        nextRoutine = await startMorningRoutine({
          userId,
          timeZone,
          startedAt: wakeAt,
        });
      }
    }

    setRoutine(nextRoutine);
    if (nextRoutine) {
      await syncMorningRoutineTaskTitles(userId, nextRoutine.id);
    }
    setTasks(nextRoutine ? await listMorningRoutineTasks(userId, nextRoutine.id) : []);
  }, [activityDate, timeZone, userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        let nextRoutine = await getMorningRoutine(userId, activityDate);
        const today = localDateInTimeZone(new Date(), timeZone);
        if (!nextRoutine && activityDate === today) {
          const wakeAt = await findWakeAtForDate(userId, timeZone, activityDate);
          if (wakeAt) {
            nextRoutine = await startMorningRoutine({
              userId,
              timeZone,
              startedAt: wakeAt,
            });
          }
        }

        if (isMounted) {
          setRoutine(nextRoutine);
          if (nextRoutine) {
            await syncMorningRoutineTaskTitles(userId, nextRoutine.id);
          }
          setTasks(nextRoutine ? await listMorningRoutineTasks(userId, nextRoutine.id) : []);
          setError(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load the morning routine.');
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [activityDate, refreshKey, timeZone, userId]);

  const toggleTask = async (task: MorningRoutineTask) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await setMorningRoutineTaskCompleted({
        userId,
        taskId: task.id,
        completed: !task.completed,
      });
      await refresh();
      onChanged?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the morning routine.');
    } finally {
      setIsSaving(false);
    }
  };

  const onEnd = async () => {
    if (!routine) {
      return;
    }

    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      const endedAt = new Date().toISOString();
      await endMorningRoutine({
        userId,
        routine,
        endedAt,
      });
      await refresh();
      onEnded?.();
      onChanged?.();
      setSavedMessage('Morning routine ended.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not end the morning routine.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      cardId="routine"
      title="Morning Routine"
      subtitle={
        durationMinutes !== null
          ? `${formatSleepDuration(durationMinutes)} · ${routine?.tasks_done ?? 0}/${routine?.tasks_total ?? 0}`
          : routine
            ? `In progress · ${routine.tasks_done}/${routine.tasks_total}`
            : activityDate === localDateInTimeZone(new Date(), timeZone)
            ? 'Starts automatically when you tap Woke up.'
            : 'No morning routine recorded for this date.'
      }
      icon={<AppIcons.HabitsHabit size={22} color={colors.primaryLight} />}
      image={photos.habits}>
      {tasks.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {activityDate === localDateInTimeZone(new Date(), timeZone)
            ? 'Wake up to start the morning routine checklist.'
            : 'No morning routine recorded for this date.'}
        </ThemedText>
      ) : (
        tasks.map((task) => (
          <Pressable
            key={task.id}
            disabled={isSaving}
            onPress={() => void toggleTask(task)}
            style={styles.taskRow}>
            <View style={[styles.checkbox, task.completed && styles.checkboxChecked]}>
              {task.completed ? (
                <ThemedText type="smallBold" style={styles.checkmark}>
                  ✓
                </ThemedText>
              ) : null}
            </View>
            <ThemedText type="smallBold" style={styles.taskTitle}>
              {task.title}
            </ThemedText>
          </Pressable>
        ))
      )}
      <Pressable
        onPress={() => void onEnd()}
        disabled={isSaving || !routine || Boolean(routine.ended_at)}
        style={[
          styles.endButton,
          (isSaving || !routine || Boolean(routine?.ended_at)) && styles.disabled,
        ]}>
        <ThemedText type="smallBold">
          {routine?.ended_at ? 'Morning routine over' : isSaving ? 'Saving…' : 'Morning routine over'}
        </ThemedText>
      </Pressable>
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
    </SectionCard>
  );
}

const styles = StyleSheet.create({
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
  endButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    minHeight: 44,
    paddingVertical: spacing.sm,
  },
  disabled: {
    opacity: 0.7,
  },
});
