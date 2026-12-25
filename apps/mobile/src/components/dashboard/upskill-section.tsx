import type { UpskillTask } from '@lifeos/shared-types';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { ensureUpskillDay, listUpskillTasks, setUpskillTaskCompleted } from '@/lib/upskill';

type UpskillSectionProps = {
  userId: string;
  activityDate: string;
};

export function UpskillSection({ userId, activityDate }: UpskillSectionProps) {
  const [tasks, setTasks] = useState<UpskillTask[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tasksDone = tasks.filter((task) => task.completed).length;

  const refresh = useCallback(async () => {
    const day = await ensureUpskillDay(userId, activityDate);
    setTasks(await listUpskillTasks(userId, day.id));
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const day = await ensureUpskillDay(userId, activityDate);
        const nextTasks = await listUpskillTasks(userId, day.id);
        if (isMounted) {
          setTasks(nextTasks);
          setError(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load upskill.');
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [activityDate, userId]);

  const toggleTask = async (task: UpskillTask) => {
    setIsSaving(true);
    setError(null);
    try {
      await setUpskillTaskCompleted({
        userId,
        taskId: task.id,
        completed: !task.completed,
      });
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the upskill task.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      title="Upskill everyday"
      subtitle={`Three tasks for today. ${tasksDone}/${tasks.length || 3} done.`}
      icon={<AppIcons.Learning size={22} color={colors.primaryLight} />}
      image={photos.career}>
      {tasks.map((task) => (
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
      ))}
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
});
