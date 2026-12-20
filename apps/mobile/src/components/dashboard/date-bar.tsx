import { shiftLocalDate } from '@lifeos/shared-utils';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { DateTimeField } from '@/components/date-time-field';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';

type DateBarProps = {
  value: string;
  today: string;
  timeZone: string;
  onChange: (nextDate: string) => void;
};

export function DateBar({ value, today, timeZone, onChange }: DateBarProps) {
  const isToday = value === today;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable
          onPress={() => onChange(shiftLocalDate(value, -1))}
          style={styles.step}
          accessibilityLabel="Previous day">
          <ThemedText type="smallBold">‹</ThemedText>
        </Pressable>
        <View style={styles.dateBlock}>
          <AppIcons.NavigationCalendar size={18} color={colors.primaryLight} />
          <ThemedText type="smallBold">{isToday ? `Today · ${value}` : value}</ThemedText>
        </View>
        <Pressable
          onPress={() => onChange(shiftLocalDate(value, 1))}
          style={styles.step}
          accessibilityLabel="Next day">
          <ThemedText type="smallBold">›</ThemedText>
        </Pressable>
        {isToday ? null : (
          <Pressable onPress={() => onChange(today)} style={styles.today}>
            <ThemedText type="smallBold">Today</ThemedText>
          </Pressable>
        )}
      </View>
      <DateTimeField label="Jump to date" value={value} timeZone={timeZone} mode="date" onChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  step: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  dateBlock: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  today: {
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
