import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';

export const DASHBOARD_SECTIONS = [
  { id: 'all', label: 'All' },
  { id: 'mass', label: 'Mass' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'routine', label: 'Morning Routine' },
  { id: 'startup', label: 'Startup' },
  { id: 'workout', label: 'Workout' },
  { id: 'upskill', label: 'Upskill' },
  { id: 'career', label: 'Career' },
  { id: 'journey', label: 'Timeline' },
  { id: 'break', label: 'Break' },
  { id: 'gym', label: 'Gym' },
  { id: 'mental', label: 'Mental Evolution' },
] as const;

export type DashboardSectionId = (typeof DASHBOARD_SECTIONS)[number]['id'];

type SectionJumpProps = {
  value: DashboardSectionId;
  onChange: (next: DashboardSectionId) => void;
  isSaturday?: boolean;
  showMentalEvolution?: boolean;
  showMorningRoutine?: boolean;
};

export function SectionJump({
  value,
  onChange,
  isSaturday = false,
  showMentalEvolution = true,
  showMorningRoutine = true,
}: SectionJumpProps) {
  const sections = DASHBOARD_SECTIONS.filter((section) => {
    if (section.id === 'gym') {
      return !isSaturday;
    }
    if (section.id === 'mass') {
      return isSaturday;
    }
    if (section.id === 'mental') {
      return showMentalEvolution;
    }
    if (section.id === 'routine') {
      return showMorningRoutine;
    }
    return true;
  });

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}>
      {sections.map((section) => {
        const selected = section.id === value;
        const timeline = section.id === 'journey';
        return (
          <Pressable
            key={section.id}
            onPress={() => onChange(section.id)}
            style={[
              styles.pill,
              timeline && styles.pillTimeline,
              selected && styles.pillSelected,
              timeline && selected && styles.pillTimelineSelected,
            ]}>
            <ThemedText
              type="smallBold"
              style={{ color: selected || timeline ? colors.text : colors.textMuted }}>
              {section.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  pill: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  pillSelected: {
    borderColor: colors.primaryLight,
    backgroundColor: colors.primary,
  },
  pillTimeline: {
    borderColor: colors.primaryLight,
    backgroundColor: 'rgba(124, 58, 237, 0.28)',
  },
  pillTimelineSelected: {
    borderColor: colors.primaryLight,
    backgroundColor: colors.primary,
  },
});
