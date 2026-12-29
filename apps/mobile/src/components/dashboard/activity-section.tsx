import type { Activity, ActivityOverlap, StartupSession, Workstream } from '@lifeos/shared-types';
import { formatSleepDuration, formatZonedDateTime, localDateInTimeZone, sleepDurationMinutes } from '@lifeos/shared-utils';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { digitsOnly } from '@/lib/numeric';
import { ActivityOverlapError, deleteActivity, listActivities, saveActivity } from '@/lib/activities';
import {
  deleteStartupSession,
  endStartupSession,
  getOpenStartupSession,
  listStartupSessions,
  startStartupSession,
} from '@/lib/startup-sessions';

type ActivitySectionProps = {
  userId: string;
  workstream: Workstream;
  activityDate: string;
  timeZone: string;
  refreshKey?: number;
};

type PendingSave = {
  id?: string;
  title: string;
  presetId: string | null;
  duration: number;
};

export function ActivitySection({
  userId,
  workstream,
  activityDate,
  timeZone,
  refreshKey = 0,
}: ActivitySectionProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [sessions, setSessions] = useState<StartupSession[]>([]);
  const [openSession, setOpenSession] = useState<StartupSession | null>(null);
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [editingId, setEditingId] = useState<string | undefined>();
  const [conflicts, setConflicts] = useState<ActivityOverlap[]>([]);
  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const label = workstream === 'career' ? 'Career' : 'Startup';
  const Icon = workstream === 'career' ? AppIcons.Career : AppIcons.ActivitiesStartup;
  const today = localDateInTimeZone(new Date(), timeZone);
  const isToday = activityDate === today;
  const sessionMinutes = useMemo(() => {
    const complete = sessions
      .map((session) => sleepDurationMinutes(session.started_at, session.ended_at))
      .filter((minutes): minutes is number => minutes !== null);
    if (complete.length === 0) {
      return null;
    }
    return complete.reduce((sum, minutes) => sum + minutes, 0);
  }, [sessions]);

  const refresh = useCallback(async () => {
    const nextActivities = await listActivities(userId, workstream, activityDate);
    setActivities(nextActivities);
    if (workstream === 'startup') {
      const [nextSessions, nextOpen] = await Promise.all([
        listStartupSessions(userId, activityDate),
        getOpenStartupSession(userId),
      ]);
      setSessions(nextSessions);
      setOpenSession(nextOpen);
    }
  }, [activityDate, userId, workstream]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const nextActivities = await listActivities(userId, workstream, activityDate);
        const nextSessions =
          workstream === 'startup' ? await listStartupSessions(userId, activityDate) : [];
        const nextOpen = workstream === 'startup' ? await getOpenStartupSession(userId) : null;
        if (isMounted) {
          setActivities(nextActivities);
          setSessions(nextSessions);
          setOpenSession(nextOpen);
          setEditingId(undefined);
          setTitle('');
          setDurationMinutes('');
          setConflicts([]);
          setPendingSave(null);
          setSavedMessage(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(
            caught instanceof Error
              ? caught.message
              : `Could not load ${label.toLowerCase()} activities.`,
          );
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [activityDate, label, refreshKey, userId, workstream]);

  const persist = async (input: PendingSave, overlapConfirmed = false) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await saveActivity({
        id: input.id,
        presetId: input.presetId,
        workstream,
        title: input.title,
        description: '',
        notes: '',
        activityDate,
        durationMinutes: input.duration,
        startedAt: null,
        endedAt: null,
        overlapConfirmed,
        isMilestone: false,
      });
      setTitle('');
      setDurationMinutes('');
      setEditingId(undefined);
      setConflicts([]);
      setPendingSave(null);
      setSavedMessage(input.id ? 'Activity updated.' : 'Activity saved.');
      await refresh();
    } catch (caught) {
      if (caught instanceof ActivityOverlapError) {
        setConflicts(caught.conflicts);
        setPendingSave(input);
        setError('These times overlap another activity. Confirm to save anyway.');
      } else {
        setError(caught instanceof Error ? caught.message : 'Could not save the activity.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const startEdit = (activity: Activity) => {
    setEditingId(activity.id);
    setTitle(activity.title);
    setDurationMinutes(String(activity.duration_minutes));
    setSavedMessage(null);
    setConflicts([]);
    setPendingSave(null);
    setError(null);
  };

  const onStartStartup = async () => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      if (openSession) {
        throw new Error('End the current startup time before starting another.');
      }
      await startStartupSession({
        userId,
        timeZone,
        startedAt: new Date().toISOString(),
      });
      await refresh();
      setSavedMessage('Startup time started.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not start startup time.');
    } finally {
      setIsSaving(false);
    }
  };

  const onEndStartup = async () => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await endStartupSession({
        userId,
        endedAt: new Date().toISOString(),
        openSession,
      });
      await refresh();
      setSavedMessage('Startup time ended.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not end startup time.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeStartupSession = async (sessionId: string) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await deleteStartupSession({
        userId,
        sessionId,
        sessionDate: activityDate,
      });
      await refresh();
      setSavedMessage('Startup time removed.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove startup time.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeActivity = async (activityId: string) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await deleteActivity({
        userId,
        activityId,
        activityDate,
        workstream,
      });
      if (editingId === activityId) {
        setEditingId(undefined);
        setTitle('');
        setDurationMinutes('');
      }
      await refresh();
      setSavedMessage(`${label} log removed.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : `Could not remove the ${label.toLowerCase()} log.`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      cardId={workstream}
      title={label}
      subtitle={
        workstream === 'startup'
          ? sessionMinutes !== null
            ? formatSleepDuration(sessionMinutes)
            : openSession
              ? 'Startup time in progress.'
              : 'Start and end startup time, then log the work.'
          : 'Log the work that moves the career.'
      }
      icon={<Icon size={22} color={colors.primaryLight} />}
      image={workstream === 'career' ? photos.career : photos.startup}>
      {workstream === 'startup' ? (
        <>
          <View style={styles.inlineRow}>
            <Pressable
              onPress={() => void onStartStartup()}
              disabled={isSaving || Boolean(openSession) || !isToday}
              style={[
                styles.action,
                styles.primary,
                (isSaving || openSession || !isToday) && styles.disabled,
              ]}>
              <ThemedText type="smallBold">{isSaving ? 'Saving…' : 'Start startup'}</ThemedText>
            </Pressable>
            <Pressable
              onPress={() => void onEndStartup()}
              disabled={isSaving || !openSession}
              style={[styles.action, styles.secondary, (isSaving || !openSession) && styles.disabled]}>
              <ThemedText type="smallBold">{isSaving ? 'Saving…' : 'End startup'}</ThemedText>
            </Pressable>
          </View>
          {sessions.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {isToday
                ? 'Tap Start startup when you begin.'
                : 'No startup time recorded for this date.'}
            </ThemedText>
          ) : (
            sessions.map((session) => (
              <View key={session.id} style={styles.activityRow}>
                <ThemedText type="small" themeColor="textSecondary" style={styles.activityTitle}>
                  {formatZonedDateTime(session.started_at, timeZone)}
                  {' – '}
                  {session.ended_at ? formatZonedDateTime(session.ended_at, timeZone) : 'In progress'}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.activityDuration}>
                  {session.ended_at
                    ? `${sleepDurationMinutes(session.started_at, session.ended_at) ?? 0} min`
                    : 'Open'}
                </ThemedText>
                {isToday ? (
                  <Pressable disabled={isSaving} onPress={() => void removeStartupSession(session.id)}>
                    <ThemedText type="small" themeColor="lavender">
                      Delete
                    </ThemedText>
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
        </>
      ) : null}
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder={editingId ? 'Edit activity' : 'Custom activity'}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      <View style={styles.inlineRow}>
        <TextInput
          value={durationMinutes}
          onChangeText={(value) => setDurationMinutes(digitsOnly(value))}
          keyboardType="number-pad"
          inputMode="numeric"
          placeholder="Minutes"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.minutes]}
        />
        <View style={styles.submitWrap}>
          <SubmitButton
            label={editingId ? 'Save' : 'Log'}
            saving={isSaving}
            disabled={!title.trim()}
            onPress={() => {
              const duration = Number(durationMinutes);
              if (!title.trim() || !Number.isInteger(duration) || duration <= 0) {
                setError('Enter a title and a positive duration.');
                return;
              }
              const existing = activities.find((activity) => activity.id === editingId);
              void persist({
                id: editingId,
                title: title.trim(),
                presetId: existing?.preset_id ?? null,
                duration,
              });
            }}
          />
        </View>
      </View>
      {editingId ? (
        <Pressable
          onPress={() => {
            setEditingId(undefined);
            setTitle('');
            setDurationMinutes('');
          }}>
          <ThemedText type="small" themeColor="lavender">
            Cancel edit
          </ThemedText>
        </Pressable>
      ) : null}
      {conflicts.length > 0 && pendingSave ? (
        <View style={styles.conflictBox}>
          {conflicts.map((conflict) => (
            <ThemedText key={conflict.id} type="small" themeColor="textSecondary">
              Overlaps {conflict.title} ({formatZonedDateTime(conflict.started_at, timeZone)} –{' '}
              {formatZonedDateTime(conflict.ended_at, timeZone)})
            </ThemedText>
          ))}
          <SubmitButton
            label="Save anyway"
            saving={isSaving}
            onPress={() => void persist(pendingSave, true)}
          />
        </View>
      ) : null}
      {activities.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No {label.toLowerCase()} activities recorded for this date.
        </ThemedText>
      ) : (
        activities.map((activity) => (
          <View key={activity.id} style={styles.activityRow}>
            <Pressable onPress={() => startEdit(activity)} style={styles.activityTitle}>
              <ThemedText type="smallBold">{activity.title}</ThemedText>
            </Pressable>
            <ThemedText type="small" themeColor="textSecondary" style={styles.activityDuration}>
              {activity.duration_minutes} min
            </ThemedText>
            {workstream === 'startup' && isToday ? (
              <Pressable disabled={isSaving} onPress={() => void removeActivity(activity.id)}>
                <ThemedText type="small" themeColor="lavender">
                  Delete
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        ))
      )}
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
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  minutes: {
    width: 104,
    flexShrink: 0,
  },
  submitWrap: {
    flex: 1,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  activityTitle: {
    flex: 1,
    minWidth: 0,
  },
  activityDuration: {
    flexShrink: 0,
  },
  conflictBox: {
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
