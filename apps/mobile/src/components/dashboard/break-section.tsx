import type { BreakLog } from '@lifeos/shared-types';
import { formatSleepDuration, sleepDurationMinutes } from '@lifeos/shared-utils';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { endBreak, getOpenBreak, listBreakLogs, startBreak } from '@/lib/breaks';

type BreakSectionProps = {
  userId: string;
  timeZone: string;
  activityDate: string;
};

export function BreakSection({ userId, timeZone, activityDate }: BreakSectionProps) {
  const [logs, setLogs] = useState<BreakLog[]>([]);
  const [openBreak, setOpenBreak] = useState<BreakLog | null>(null);
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const totalMinutes = useMemo(() => {
    const complete = logs
      .map((log) => sleepDurationMinutes(log.started_at, log.ended_at))
      .filter((minutes): minutes is number => minutes !== null);
    if (complete.length === 0) {
      return null;
    }
    return complete.reduce((sum, minutes) => sum + minutes, 0);
  }, [logs]);

  const refresh = useCallback(async () => {
    const [nextLogs, nextOpen] = await Promise.all([
      listBreakLogs(userId, activityDate),
      getOpenBreak(userId),
    ]);
    setLogs(nextLogs);
    setOpenBreak(nextOpen);
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const [nextLogs, nextOpen] = await Promise.all([
          listBreakLogs(userId, activityDate),
          getOpenBreak(userId),
        ]);
        if (isMounted) {
          setLogs(nextLogs);
          setOpenBreak(nextOpen);
          setReason('');
          setSavedMessage(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load breaks.');
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [activityDate, userId]);

  const onStart = async () => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await startBreak({
        userId,
        timeZone,
        startedAt: new Date().toISOString(),
        reason,
      });
      setReason('');
      await refresh();
      setSavedMessage('Break started.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not start the break.');
    } finally {
      setIsSaving(false);
    }
  };

  const onEnd = async () => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await endBreak({
        userId,
        endedAt: new Date().toISOString(),
        reason,
        openBreak,
      });
      setReason('');
      await refresh();
      setSavedMessage('Break ended.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not end the break.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      cardId="break"
      title="Break"
      subtitle={
        totalMinutes !== null
          ? formatSleepDuration(totalMinutes)
          : openBreak
            ? 'Break in progress. Tap End Break when you return.'
            : 'Tap Start Break, then End Break to record the duration.'
      }
      icon={<AppIcons.Clock size={22} color={colors.primaryLight} />}
      image={photos.habits}>
      <TextInput
        value={reason}
        onChangeText={setReason}
        placeholder="Optional reason"
        placeholderTextColor={colors.textMuted}
        editable={!isSaving}
        style={styles.input}
      />
      <View style={styles.actions}>
        <Pressable
          onPress={() => void onStart()}
          disabled={isSaving || Boolean(openBreak)}
          style={[styles.action, styles.primary, (isSaving || openBreak) && styles.disabled]}>
          <ThemedText type="smallBold">{isSaving ? 'Saving…' : 'Start Break'}</ThemedText>
        </Pressable>
        <Pressable
          onPress={() => void onEnd()}
          disabled={isSaving || !openBreak}
          style={[styles.action, styles.secondary, (isSaving || !openBreak) && styles.disabled]}>
          <ThemedText type="smallBold">{isSaving ? 'Saving…' : 'End Break'}</ThemedText>
        </Pressable>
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
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  disabled: {
    opacity: 0.7,
  },
});
