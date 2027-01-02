import type { MorningWorkout } from '@lifeos/shared-types';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import {
  deleteMorningWorkout,
  listMorningWorkoutsForDate,
  saveMorningWorkout,
} from '@/lib/morning-workout';

type WorkoutSectionProps = {
  userId: string;
  activityDate: string;
};

export function WorkoutSection({ userId, activityDate }: WorkoutSectionProps) {
  const [workouts, setWorkouts] = useState<MorningWorkout[]>([]);
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const nextWorkouts = await listMorningWorkoutsForDate(userId, activityDate);
    setWorkouts(nextWorkouts);
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const loadWorkout = async () => {
      try {
        const nextWorkouts = await listMorningWorkoutsForDate(userId, activityDate);
        if (isMounted) {
          setWorkouts(nextWorkouts);
          setDescription('');
          setSavedMessage(null);
          setError(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load the secondary workout.');
        }
      }
    };

    void loadWorkout();

    return () => {
      isMounted = false;
    };
  }, [activityDate, userId]);

  const persist = async () => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await saveMorningWorkout({
        userId,
        activityDate,
        description,
      });
      setDescription('');
      await refresh();
      setSavedMessage('Secondary workout saved.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the secondary workout.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeWorkout = async (workoutId: string) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await deleteMorningWorkout(userId, workoutId);
      await refresh();
      setSavedMessage('Secondary workout removed.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove the secondary workout.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      cardId="workout"
      title="Secondary Workout"
      subtitle="Separate from gym. You can log more than one."
      icon={<AppIcons.MorningWorkout size={22} color={colors.primaryLight} />}
      image={photos.workout}>
      {workouts.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Missed
        </ThemedText>
      ) : (
        workouts.map((workout) => (
          <View key={workout.id} style={styles.workoutRow}>
            <ThemedText type="smallBold" style={styles.workoutText}>
              {workout.activity_description?.trim() || 'Logged'}
            </ThemedText>
            <Pressable disabled={isSaving} onPress={() => void removeWorkout(workout.id)}>
              <ThemedText type="small" themeColor="lavender">
                Delete
              </ThemedText>
            </Pressable>
          </View>
        ))
      )}
      <View style={styles.saveRow}>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Description"
          placeholderTextColor={colors.textMuted}
          editable={!isSaving}
          style={[styles.input, styles.flex]}
        />
        <SubmitButton
          label={workouts.length > 0 ? 'Log another' : 'Log'}
          saving={isSaving}
          disabled={!description.trim()}
          onPress={() => void persist()}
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
  workoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  workoutText: {
    flex: 1,
    minWidth: 0,
  },
});
