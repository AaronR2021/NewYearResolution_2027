import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { StatusPills } from '@/components/dashboard/status-pills';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import {
  getGymAttendance,
  gymStatus,
  saveGymAttendance,
  type GymAttendanceStatus,
} from '@/lib/gym';
import { digitsOnly } from '@/lib/numeric';

const ATTENDANCE_OPTIONS: { value: GymAttendanceStatus; label: string }[] = [
  { value: 'attended', label: 'Attended' },
  { value: 'not_attended', label: 'Missed' },
  { value: 'not_recorded', label: 'Clear' },
];

type GymSectionProps = {
  userId: string;
  activityDate: string;
};

export function GymSection({ userId, activityDate }: GymSectionProps) {
  const [status, setStatus] = useState<GymAttendanceStatus>('not_recorded');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [notes, setNotes] = useState('');
  const [savedDuration, setSavedDuration] = useState('');
  const [savedNotes, setSavedNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const row = await getGymAttendance(userId, activityDate);
    setStatus(gymStatus(row));
    setDurationMinutes('');
    setNotes('');
    setSavedDuration(row?.duration_minutes ? String(row.duration_minutes) : '');
    setSavedNotes(row?.notes ?? '');
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const loadGym = async () => {
      try {
        const row = await getGymAttendance(userId, activityDate);
        if (isMounted) {
          setStatus(gymStatus(row));
          setDurationMinutes('');
          setNotes('');
          setSavedDuration(row?.duration_minutes ? String(row.duration_minutes) : '');
          setSavedNotes(row?.notes ?? '');
          setSavedMessage(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load gym records.');
        }
      }
    };

    void loadGym();

    return () => {
      isMounted = false;
    };
  }, [activityDate, userId]);

  const persist = async (nextStatus: GymAttendanceStatus) => {
    setStatus(nextStatus);
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      const durationToSave =
        nextStatus === 'not_recorded' ? '' : durationMinutes.trim() || savedDuration;
      const notesToSave = nextStatus === 'not_recorded' ? '' : notes.trim() || savedNotes;
      await saveGymAttendance({
        userId,
        attendanceDate: activityDate,
        status: nextStatus,
        durationMinutes: durationToSave,
        notes: notesToSave,
      });
      setDurationMinutes('');
      setNotes('');
      setSavedDuration(durationToSave);
      setSavedNotes(notesToSave);
      setSavedMessage(nextStatus === 'not_recorded' ? 'Gym cleared.' : 'Gym saved.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save gym attendance.');
      await load();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      cardId="gym"
      title="Gym"
      subtitle="Record attendance for today."
      icon={<AppIcons.ActivitiesGym size={22} color={colors.primaryLight} />}
      image={photos.gym}>
      <StatusPills
        options={ATTENDANCE_OPTIONS}
        value={status}
        disabled={isSaving}
        onChange={(nextStatus) => void persist(nextStatus)}
      />
      {savedDuration || savedNotes ? (
        <ThemedText type="small" themeColor="textSecondary">
          Saved: {[savedDuration ? `${savedDuration} min` : null, savedNotes].filter(Boolean).join(' · ')}
        </ThemedText>
      ) : null}
      <View style={styles.saveRow}>
        <TextInput
          value={durationMinutes}
          onChangeText={(value) => setDurationMinutes(digitsOnly(value))}
          keyboardType="number-pad"
          inputMode="numeric"
          placeholder="Optional minutes"
          placeholderTextColor={colors.textMuted}
          editable={status !== 'not_recorded' && !isSaving}
          style={[styles.input, styles.minutes]}
        />
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional notes"
          placeholderTextColor={colors.textMuted}
          editable={status !== 'not_recorded' && !isSaving}
          style={[styles.input, styles.flex]}
        />
      </View>
      <SubmitButton
        label="Save gym details"
        saving={isSaving}
        disabled={status === 'not_recorded' || (!durationMinutes.trim() && !notes.trim())}
        onPress={() => void persist(status)}
      />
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
  minutes: {
    width: 88,
    flexShrink: 0,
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
