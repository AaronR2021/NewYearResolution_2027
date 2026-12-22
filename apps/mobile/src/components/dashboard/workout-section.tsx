import type { RecordStatus } from '@lifeos/shared-types';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { StatusPills } from '@/components/dashboard/status-pills';
import { SubmitButton } from '@/components/dashboard/submit-button';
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
  const [savedDescription, setSavedDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const workout = await getMorningWorkout(userId, activityDate);
    setStatus(workoutStatus(workout));
    setDescription('');
    setSavedDescription(workout?.activity_description ?? '');
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const loadWorkout = async () => {
      try {
        const workout = await getMorningWorkout(userId, activityDate);
        if (isMounted) {
          setStatus(workoutStatus(workout));
          setDescription('');
          setSavedDescription(workout?.activity_description ?? '');
          setSavedMessage(null);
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
    setSavedMessage(null);
    try {
      const descriptionToSave =
        nextStatus === 'not_recorded' ? '' : nextDescription.trim() || savedDescription;
      await saveMorningWorkout({
        userId,
        activityDate,
        status: nextStatus,
        description: descriptionToSave,
      });
      setDescription('');
      setSavedDescription(descriptionToSave);
      setSavedMessage(nextStatus === 'not_recorded' ? 'Workout cleared.' : 'Workout saved.');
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
      {savedDescription ? (
        <ThemedText type="small" themeColor="textSecondary">
          Saved: {savedDescription}
        </ThemedText>
      ) : null}
      <View style={styles.saveRow}>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Optional description"
          placeholderTextColor={colors.textMuted}
          editable={status !== 'not_recorded' && !isSaving}
          style={[styles.input, styles.flex]}
        />
        <SubmitButton
          label="Save"
          saving={isSaving}
          disabled={status === 'not_recorded' || !description.trim()}
          onPress={() => void persist(status, description)}
        />
      </View>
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
  saveRow: {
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
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
  },
});
