import type { ProgressPhotoCountdown } from '@lifeos/shared-types';
import { formatZonedDateTime, zonedLocalInputToIso } from '@lifeos/shared-utils';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { StatusPills } from '@/components/dashboard/status-pills';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import {
  getGymAttendance,
  getProgressPhotoCountdown,
  gymStatus,
  isProgressPhotoUploadLocked,
  saveGymAttendance,
  uploadProgressPhoto,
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
  timeZone: string;
  activityDate: string;
};

export function GymSection({ userId, timeZone, activityDate }: GymSectionProps) {
  const [status, setStatus] = useState<GymAttendanceStatus>('not_recorded');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [notes, setNotes] = useState('');
  const [savedDuration, setSavedDuration] = useState('');
  const [savedNotes, setSavedNotes] = useState('');
  const [countdown, setCountdown] = useState<ProgressPhotoCountdown | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const uploadLocked = isProgressPhotoUploadLocked(countdown);

  const load = useCallback(async () => {
    const [row, nextCountdown] = await Promise.all([
      getGymAttendance(userId, activityDate),
      getProgressPhotoCountdown(),
    ]);
    setStatus(gymStatus(row));
    setDurationMinutes('');
    setNotes('');
    setSavedDuration(row?.duration_minutes ? String(row.duration_minutes) : '');
    setSavedNotes(row?.notes ?? '');
    setCountdown(nextCountdown);
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const loadGym = async () => {
      try {
        const [row, nextCountdown] = await Promise.all([
          getGymAttendance(userId, activityDate),
          getProgressPhotoCountdown(),
        ]);
        if (isMounted) {
          setStatus(gymStatus(row));
          setDurationMinutes('');
          setNotes('');
          setSavedDuration(row?.duration_minutes ? String(row.duration_minutes) : '');
          setSavedNotes(row?.notes ?? '');
          setSavedMessage(null);
          setCountdown(nextCountdown);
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

  const onUploadPhoto = async () => {
    if (uploadLocked) {
      setError('A new progress photo can be uploaded only after 30 days have passed since the last upload.');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo library permission is required to upload a progress photo.');
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (picked.canceled || !picked.assets[0]) {
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await uploadProgressPhoto({
        userId,
        uri: picked.assets[0].uri,
        mimeType: picked.assets[0].mimeType,
        capturedAt: zonedLocalInputToIso(`${activityDate}T12:00`, timeZone),
        weightKg: '',
        notes: '',
      });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not upload the progress photo.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      title="Gym"
      subtitle="Photos unlock 30 days after the last upload."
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
      <ThemedText type="small" themeColor="textSecondary">
        {countdown?.next_target_at
          ? `Next photo ${formatZonedDateTime(countdown.next_target_at, timeZone)}`
          : 'The first progress photo can be uploaded now.'}
      </ThemedText>
      <Pressable
        onPress={() => void onUploadPhoto()}
        disabled={isSaving || uploadLocked}
        style={[styles.photoButton, (isSaving || uploadLocked) && styles.disabled]}>
        <AppIcons.ProgressPhoto size={18} color={colors.primaryLight} />
        <ThemedText type="smallBold">
          {uploadLocked ? 'Photo locked for 30 days' : 'Upload progress photo'}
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
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
  },
  disabled: {
    opacity: 0.6,
  },
});
