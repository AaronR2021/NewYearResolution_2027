import type { Activity, ActivityOverlap, ActivityPreset, Workstream } from '@lifeos/shared-types';
import { formatZonedDateTime } from '@lifeos/shared-utils';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { digitsOnly } from '@/lib/numeric';
import {
  ActivityOverlapError,
  deletePreset,
  listActivities,
  listPresets,
  saveActivity,
  savePreset,
  setPresetActive,
} from '@/lib/activities';

type ActivitySectionProps = {
  userId: string;
  workstream: Workstream;
  activityDate: string;
  timeZone: string;
};

type PendingSave = {
  id?: string;
  title: string;
  presetId: string | null;
  duration: number;
};

export function ActivitySection({ userId, workstream, activityDate, timeZone }: ActivitySectionProps) {
  const [presets, setPresets] = useState<ActivityPreset[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [presetName, setPresetName] = useState('');
  const [editingId, setEditingId] = useState<string | undefined>();
  const [editingPresetId, setEditingPresetId] = useState<string | undefined>();
  const [managePresets, setManagePresets] = useState(false);
  const [conflicts, setConflicts] = useState<ActivityOverlap[]>([]);
  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const label = workstream === 'career' ? 'Career' : 'Startup';
  const Icon = workstream === 'career' ? AppIcons.Career : AppIcons.ActivitiesStartup;

  const refresh = useCallback(async () => {
    const [nextPresets, nextActivities] = await Promise.all([
      listPresets(userId, workstream),
      listActivities(userId, workstream, activityDate),
    ]);
    setPresets(nextPresets);
    setActivities(nextActivities);
  }, [activityDate, userId, workstream]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const [nextPresets, nextActivities] = await Promise.all([
          listPresets(userId, workstream),
          listActivities(userId, workstream, activityDate),
        ]);
        if (isMounted) {
          setPresets(nextPresets);
          setActivities(nextActivities);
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
  }, [activityDate, label, userId, workstream]);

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

  const onCreatePreset = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await savePreset({
        userId,
        workstream,
        name: presetName,
        description: '',
        presetId: editingPresetId,
      });
      setPresetName('');
      setEditingPresetId(undefined);
      setSavedMessage(editingPresetId ? 'Preset updated.' : 'Preset saved.');
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the preset.');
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

  return (
    <SectionCard
      title={label}
      subtitle={workstream === 'career' ? 'Log the work that moves the career.' : 'Log the work that builds the startup.'}
      icon={<Icon size={22} color={colors.primaryLight} />}
      image={workstream === 'career' ? photos.career : photos.startup}>
      <View style={styles.presetRow}>
        {presets
          .filter((preset) => preset.is_active)
          .map((preset) => (
            <Pressable
              key={preset.id}
              disabled={isSaving}
              onPress={() =>
                void persist({ title: preset.name, presetId: preset.id, duration: 60 })
              }
              style={styles.presetChip}>
              <ThemedText type="smallBold">{preset.name}</ThemedText>
            </Pressable>
          ))}
      </View>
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
          <Pressable key={activity.id} onPress={() => startEdit(activity)} style={styles.activityRow}>
            <ThemedText type="smallBold" style={styles.activityTitle}>
              {activity.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.activityDuration}>
              {activity.duration_minutes} min
            </ThemedText>
          </Pressable>
        ))
      )}
      <View style={styles.inlineRow}>
        <TextInput
          value={presetName}
          onChangeText={setPresetName}
          placeholder={editingPresetId ? 'Rename preset' : 'New preset'}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.flex]}
        />
        <SubmitButton
          label={editingPresetId ? 'Save' : 'Add'}
          saving={isSaving}
          disabled={!presetName.trim()}
          onPress={() => void onCreatePreset()}
        />
      </View>
      <Pressable onPress={() => setManagePresets((current) => !current)}>
        <ThemedText type="small" themeColor="lavender">
          {managePresets ? 'Hide presets' : 'Manage presets'}
        </ThemedText>
      </Pressable>
      {managePresets
        ? presets.map((preset) => (
            <View key={preset.id} style={styles.manageRow}>
              <ThemedText type="smallBold" style={styles.flex}>
                {preset.name}
                {preset.is_active ? '' : ' (inactive)'}
              </ThemedText>
              <Pressable
                onPress={() => {
                  setEditingPresetId(preset.id);
                  setPresetName(preset.name);
                }}>
                <ThemedText type="small" themeColor="lavender">
                  Edit
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => {
                  void setPresetActive(userId, preset.id, !preset.is_active)
                    .then(() => refresh())
                    .catch((caught) => {
                      setError(
                        caught instanceof Error ? caught.message : 'Could not update the preset.',
                      );
                    });
                }}>
                <ThemedText type="small" themeColor="lavender">
                  {preset.is_active ? 'Off' : 'On'}
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => {
                  void deletePreset(userId, preset.id)
                    .then(() => refresh())
                    .catch((caught) => {
                      setError(
                        caught instanceof Error ? caught.message : 'Could not delete the preset.',
                      );
                    });
                }}>
                <ThemedText type="small" themeColor="lavender">
                  Delete
                </ThemedText>
              </Pressable>
            </View>
          ))
        : null}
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
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  presetChip: {
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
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
  flex: {
    flex: 1,
    minWidth: 0,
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
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
