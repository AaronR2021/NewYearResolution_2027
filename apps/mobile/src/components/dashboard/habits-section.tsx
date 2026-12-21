import type { Habit, RecordStatus } from '@lifeos/shared-types';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { StatusPills } from '@/components/dashboard/status-pills';
import { ThemedText } from '@/components/themed-text';
import { colors, spacing } from '@/constants/tokens';
import { habitStatus, listActiveHabits, listHabitLogs, saveHabitStatus } from '@/lib/habits';

const STATUS_OPTIONS: { value: RecordStatus; label: string }[] = [
  { value: 'completed', label: 'Done' },
  { value: 'not_completed', label: 'Missed' },
  { value: 'not_recorded', label: 'Clear' },
];

function HabitIcon({ name }: { name: string }) {
  const color = colors.primaryLight;
  if (name === 'Klimless') {
    return <AppIcons.Klimless size={18} color={color} />;
  }
  if (name === 'No smoking') {
    return <AppIcons.NoSmoking size={18} color={color} />;
  }
  if (name === 'No social media scrolling') {
    return <AppIcons.NoSocialMedia size={18} color={color} />;
  }
  if (name === 'Gym') {
    return <AppIcons.GymOutline size={18} color={color} />;
  }
  return <AppIcons.HabitsHabit size={18} color={color} />;
}

type HabitsSectionProps = {
  userId: string;
  activityDate: string;
};

export function HabitsSection({ userId, activityDate }: HabitsSectionProps) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [statuses, setStatuses] = useState<Record<string, RecordStatus>>({});
  const [savingHabitId, setSavingHabitId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [nextHabits, nextLogs] = await Promise.all([
      listActiveHabits(userId),
      listHabitLogs(userId, activityDate),
    ]);
    const nextStatuses: Record<string, RecordStatus> = {};
    for (const habit of nextHabits) {
      nextStatuses[habit.id] = habitStatus(nextLogs.find((log) => log.habit_id === habit.id));
    }
    setHabits(nextHabits);
    setStatuses(nextStatuses);
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const [nextHabits, nextLogs] = await Promise.all([
          listActiveHabits(userId),
          listHabitLogs(userId, activityDate),
        ]);
        if (!isMounted) {
          return;
        }
        const nextStatuses: Record<string, RecordStatus> = {};
        for (const habit of nextHabits) {
          nextStatuses[habit.id] = habitStatus(nextLogs.find((log) => log.habit_id === habit.id));
        }
        setHabits(nextHabits);
        setStatuses(nextStatuses);
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load habits.');
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [activityDate, userId]);

  const onChangeStatus = async (habitId: string, status: RecordStatus) => {
    setSavingHabitId(habitId);
    setError(null);
    setStatuses((current) => ({ ...current, [habitId]: status }));
    try {
      await saveHabitStatus({ userId, habitId, activityDate, status });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the habit.');
      await refresh();
    } finally {
      setSavingHabitId(null);
    }
  };

  return (
    <SectionCard
      title="Habits"
      subtitle="Mark each habit for this day."
      icon={<AppIcons.HabitsHabit size={22} color={colors.primaryLight} />}
      image={photos.habits}>
      {habits.map((habit) => (
        <View key={habit.id} style={styles.habitRow}>
          <View style={styles.habitName}>
            <HabitIcon name={habit.name} />
            <ThemedText type="smallBold" style={styles.habitLabel}>
              {habit.name}
            </ThemedText>
          </View>
          <StatusPills
            options={STATUS_OPTIONS}
            value={statuses[habit.id] ?? 'not_recorded'}
            disabled={savingHabitId === habit.id}
            onChange={(status) => void onChangeStatus(habit.id, status)}
          />
        </View>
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
  habitRow: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  habitName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  habitLabel: {
    flex: 1,
  },
});
