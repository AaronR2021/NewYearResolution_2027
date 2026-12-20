import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';

export type StatusPillOption<T extends string> = {
  value: T;
  label: string;
};

type StatusPillsProps<T extends string> = {
  options: StatusPillOption<T>[];
  value: T;
  disabled?: boolean;
  onChange: (value: T) => void;
};

function StatusIcon({ value, color }: { value: string; color: string }) {
  if (value === 'completed' || value === 'attended') {
    return <AppIcons.Completed size={16} color={color} />;
  }
  if (value === 'not_completed' || value === 'not_attended') {
    return <AppIcons.NotCompleted size={16} color={color} />;
  }
  return <AppIcons.NotRecorded size={16} color={color} />;
}

export function StatusPills<T extends string>({
  options,
  value,
  disabled,
  onChange,
}: StatusPillsProps<T>) {
  return (
    <View style={styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        const color = selected ? colors.text : colors.textMuted;
        return (
          <Pressable
            key={option.value}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[styles.pill, selected && styles.pillSelected, disabled && styles.disabled]}>
            <StatusIcon value={option.value} color={selected ? colors.primaryLight : color} />
            <ThemedText type="small" style={{ color }}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  pillSelected: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.primary,
  },
  disabled: {
    opacity: 0.6,
  },
});
