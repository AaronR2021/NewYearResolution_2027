import type { RecordStatus } from '@lifeos/shared-types';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { StatusPills } from '@/components/dashboard/status-pills';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { getMorningWorkout, saveMorningWorkout, workoutStatus } from '@/lib/morning-workout';

const STATUS_OPTIONS: { value: RecordStatus; label: string }[] = [
  { value: 'completed', label: 'Done' },
  { value: 'not_completed', label: 'Missed' },
  { value: 'not_recorded', label: 'Clear' },
];

type WorkoutSectionProps = {
  userId: string;
  activityDate: string;
};

export function WorkoutSection({ userId, activityDate }: WorkoutSectionProps) {
  const [status, setStatus] = useState<RecordStatus>('not_recorded');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const workout = await getMorningWorkout(userId, activityDate);
    setStatus(workoutStatus(workout));
    setDescription(workout?.activity_description ?? '');
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const loadWorkout = async () => {
      try {
        const workout = await getMorningWorkout(userId, activityDate);
        if (isMounted) {
          setStatus(workoutStatus(workout));
          setDescription(workout?.activity_description ?? '');
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load the morning workout.');
        }
      }
    };

    void loadWorkout();

    return () => {
      isMounted = false;
    };
  }, [activityDate, userId]);

  const persist = async (nextStatus: RecordStatus, nextDescription = description) => {
    setStatus(nextStatus);
    setIsSaving(true);
    setError(null);
    try {
      await saveMorningWorkout({
        userId,
        activityDate,
        status: nextStatus,
        description: nextStatus === 'not_recorded' ? '' : nextDescription,
      });
      if (nextStatus === 'not_recorded') {
        setDescription('');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the morning workout.');
      await load();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      title="Morning workout"
      subtitle="Separate from gym."
      icon={<AppIcons.MorningWorkout size={22} color={colors.primaryLight} />}
      image={photos.workout}>
      <StatusPills
        options={STATUS_OPTIONS}
        value={status}
        disabled={isSaving}
        onChange={(nextStatus) => void persist(nextStatus)}
      />
      <TextInput
        value={description}
        onChangeText={setDescription}
        onBlur={() => {
          if (status !== 'not_recorded') {
            void persist(status, description);
          }
        }}
        placeholder="Optional description"
        placeholderTextColor={colors.textMuted}
        editable={status !== 'not_recorded'}
        style={styles.input}
      />
      {error ? (
        <ThemedText type="small" themeColor="lavender">
          {error}
        </ThemedText>
      ) : null}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  input: {
    color: colors.text,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
  },
});
