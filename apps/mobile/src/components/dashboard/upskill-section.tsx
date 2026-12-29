import type { UpskillLog } from '@lifeos/shared-types';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { deleteUpskillLog, listUpskillLogsForDate, saveUpskillLog } from '@/lib/upskill';

type UpskillSectionProps = {
  userId: string;
  activityDate: string;
};

export function UpskillSection({ userId, activityDate }: UpskillSectionProps) {
  const [logs, setLogs] = useState<UpskillLog[]>([]);
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLogs(await listUpskillLogsForDate(userId, activityDate));
  }, [activityDate, userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const nextLogs = await listUpskillLogsForDate(userId, activityDate);
        if (isMounted) {
          setLogs(nextLogs);
          setDescription('');
          setSavedMessage(null);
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

  const persist = async () => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await saveUpskillLog({
        userId,
        logDate: activityDate,
        description,
      });
      setDescription('');
      await refresh();
      setSavedMessage('Upskill saved.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the upskill log.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeLog = async (logId: string) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await deleteUpskillLog(userId, logId);
      await refresh();
      setSavedMessage('Upskill log removed.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove the upskill log.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      cardId="upskill"
      title="Upskill everyday"
      subtitle="You can log more than one."
      icon={<AppIcons.Learning size={22} color={colors.primaryLight} />}
      image={photos.career}>
      {logs.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No logs yet.
        </ThemedText>
      ) : (
        logs.map((log) => (
          <View key={log.id} style={styles.logRow}>
            <ThemedText type="smallBold" style={styles.logText}>
              {log.description}
            </ThemedText>
            <Pressable disabled={isSaving} onPress={() => void removeLog(log.id)}>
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
          label={logs.length > 0 ? 'Log another' : 'Log'}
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
  logRow: {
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
  logText: {
    flex: 1,
    minWidth: 0,
  },
});
