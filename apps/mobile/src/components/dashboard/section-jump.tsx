import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';

export const DASHBOARD_SECTIONS = [
  { id: 'all', label: 'All' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'routine', label: 'Morning Routine' },
  { id: 'startup', label: 'Startup' },
  { id: 'workout', label: 'Workout' },
  { id: 'upskill', label: 'Upskill' },
  { id: 'career', label: 'Career' },
  { id: 'journey', label: 'Timeline' },
  { id: 'break', label: 'Break' },
  { id: 'gym', label: 'Gym' },
] as const;

export type DashboardSectionId = (typeof DASHBOARD_SECTIONS)[number]['id'];

type SectionJumpProps = {
  value: DashboardSectionId;
  onChange: (next: DashboardSectionId) => void;
};

export function SectionJump({ value, onChange }: SectionJumpProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}>
      {DASHBOARD_SECTIONS.map((section) => {
        const selected = section.id === value;
        return (
          <Pressable
            key={section.id}
            onPress={() => onChange(section.id)}
            style={[styles.pill, selected && styles.pillSelected]}>
            <ThemedText type="smallBold" style={{ color: selected ? colors.text : colors.textMuted }}>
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
    borderColor: colors.primary,
    backgroundColor: colors.surfaceElevated,
  },
});
