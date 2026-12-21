import type { SleepLog } from '@lifeos/shared-types';
import {
  formatSleepDuration,
  formatZonedDateTime,
  localDateInTimeZone,
  sleepDurationMinutes,
} from '@lifeos/shared-utils';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import {
  findOpenSleepLog,
  listSleepLogs,
  saveBedtimeCheckIn,
  saveWakeCheckIn,
} from '@/lib/sleep';

type SleepSectionProps = {
  userId: string;
  timeZone: string;
};

export function SleepSection({ userId, timeZone }: SleepSectionProps) {
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = localDateInTimeZone(new Date(), timeZone);
  const openLog = useMemo(() => findOpenSleepLog(logs), [logs]);
  const tonight = logs.find((log) => log.sleep_date === today) ?? openLog;
  const duration = tonight ? sleepDurationMinutes(tonight.bedtime_at, tonight.wake_at) : null;

  const refresh = useCallback(async () => {
    setLogs(await listSleepLogs(userId));
  }, [userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const nextLogs = await listSleepLogs(userId);
        if (isMounted) {
          setLogs(nextLogs);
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
  }, [userId]);

  const onGoodNight = async () => {
    const bedtimeAt = new Date().toISOString();
    const sleepDate = localDateInTimeZone(bedtimeAt, timeZone);
    if (logs.find((log) => log.sleep_date === sleepDate)?.bedtime_at) {
      setError('Bedtime is already recorded for this night.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await saveBedtimeCheckIn({ userId, timeZone, bedtimeAt });
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save bedtime.');
    } finally {
      setIsSaving(false);
    }
  };

  const onWokeUp = async () => {
    const wakeAt = new Date().toISOString();
    const sleepDate = openLog?.sleep_date ?? today;
    const existing = openLog ?? logs.find((log) => log.sleep_date === sleepDate) ?? null;
    if (existing?.wake_at) {
      setError('Wake-up is already recorded for this night.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await saveWakeCheckIn({ userId, wakeAt, sleepDate, openLog: existing });
      await refresh();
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
        duration !== null
          ? formatSleepDuration(duration)
          : openLog
            ? 'Bedtime saved. Tap Woke up when you rise.'
            : 'One tap saves the current time.'
      }
      icon={<AppIcons.ActivitiesSleep size={22} color={colors.primaryLight} />}
      image={photos.sleep}>
      <View style={styles.actions}>
        <Pressable
          onPress={() => void onGoodNight()}
          disabled={isSaving}
          style={[styles.action, styles.primary, isSaving && styles.disabled]}>
          <AppIcons.SleepOutline size={18} color={colors.text} />
          <ThemedText type="smallBold">Good night</ThemedText>
        </Pressable>
        <Pressable
          onPress={() => void onWokeUp()}
          disabled={isSaving}
          style={[styles.action, styles.secondary, isSaving && styles.disabled]}>
          <AppIcons.ProgressSleep size={18} color={colors.primaryLight} />
          <ThemedText type="smallBold">Woke up</ThemedText>
        </Pressable>
      </View>
      {tonight ? (
        <ThemedText type="small" themeColor="textSecondary">
          Bedtime {formatZonedDateTime(tonight.bedtime_at, timeZone)} · Wake-up{' '}
          {formatZonedDateTime(tonight.wake_at, timeZone)}
        </ThemedText>
      ) : null}
      {logs.slice(0, 5).map((log) => {
        const nightDuration = sleepDurationMinutes(log.bedtime_at, log.wake_at);
        return (
          <View key={log.id} style={styles.nightRow}>
            <ThemedText type="smallBold">{log.sleep_date}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {nightDuration === null ? 'Incomplete' : formatSleepDuration(nightDuration)}
            </ThemedText>
          </View>
        );
      })}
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
  nightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
