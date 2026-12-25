import type { SleepLog } from '@lifeos/shared-types';
import { formatSleepDuration, sleepDurationMinutes } from '@lifeos/shared-utils';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { startMorningRoutine } from '@/lib/morning-routine';
import { getOpenSleepLog, listSleepLogsForDate, saveBedtimeCheckIn, saveWakeCheckIn } from '@/lib/sleep';

type SleepSectionProps = {
  userId: string;
  timeZone: string;
  activityDate: string;
  onWakeSaved?: () => void;
};

export function SleepSection({ userId, timeZone, activityDate, onWakeSaved }: SleepSectionProps) {
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [openLog, setOpenLog] = useState<SleepLog | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const totalMinutes = useMemo(() => {
    const complete = logs
      .map((log) => sleepDurationMinutes(log.bedtime_at, log.wake_at))
      .filter((minutes): minutes is number => minutes !== null);
    if (complete.length === 0) {
      return null;
    }
    return complete.reduce((sum, minutes) => sum + minutes, 0);
  }, [logs]);

  const refresh = useCallback(async () => {
    const [nextLogs, nextOpen] = await Promise.all([
      listSleepLogsForDate(userId, activityDate),
      getOpenSleepLog(userId),
    ]);
    setLogs(nextLogs);
    setOpenLog(nextOpen);
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const [nextLogs, nextOpen] = await Promise.all([
          listSleepLogsForDate(userId, activityDate),
          getOpenSleepLog(userId),
        ]);
        if (isMounted) {
          setLogs(nextLogs);
          setOpenLog(nextOpen);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load sleep records.');
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [activityDate, userId]);

  const onGoodNight = async () => {
    if (openLog) {
      setError('Wake up from the current sleep before starting another.');
      return;
    }

    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await saveBedtimeCheckIn({
        userId,
        timeZone,
        bedtimeAt: new Date().toISOString(),
      });
      await refresh();
      setSavedMessage('Bedtime saved.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save bedtime.');
    } finally {
      setIsSaving(false);
    }
  };

  const onWokeUp = async () => {
    if (!openLog) {
      setError('Record bedtime before wake-up.');
      return;
    }

    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      const wakeAt = new Date().toISOString();
      await saveWakeCheckIn({
        userId,
        wakeAt,
        openLog,
      });
      await startMorningRoutine({
        userId,
        timeZone,
        startedAt: wakeAt,
      });
      await refresh();
      onWakeSaved?.();
      setSavedMessage('Wake-up saved. Morning routine started.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save wake-up.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      title="Sleep"
      subtitle={
        totalMinutes !== null
          ? formatSleepDuration(totalMinutes)
          : openLog
            ? 'Bedtime saved. Tap Woke up when you rise.'
            : 'Total sleep for this day.'
      }
      icon={<AppIcons.ActivitiesSleep size={22} color={colors.primaryLight} />}
      image={photos.sleep}>
      <View style={styles.actions}>
        <Pressable
          onPress={() => void onGoodNight()}
          disabled={isSaving}
          style={[styles.action, styles.primary, isSaving && styles.disabled]}>
          <AppIcons.SleepOutline size={18} color={colors.text} />
          <ThemedText type="smallBold">{isSaving ? 'Saving…' : 'Good night'}</ThemedText>
        </Pressable>
        <Pressable
          onPress={() => void onWokeUp()}
          disabled={isSaving || !openLog}
          style={[styles.action, styles.secondary, (isSaving || !openLog) && styles.disabled]}>
          <AppIcons.ProgressSleep size={18} color={colors.primaryLight} />
          <ThemedText type="smallBold">{isSaving ? 'Saving…' : 'Woke up'}</ThemedText>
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
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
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
