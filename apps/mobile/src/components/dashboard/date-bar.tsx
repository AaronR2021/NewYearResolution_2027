import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { localDateInTimeZone, shiftLocalDate, zonedLocalInputToIso } from '@lifeos/shared-utils';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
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
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable
          onPress={() => onChange(shiftLocalDate(value, -1))}
          style={styles.step}
          accessibilityLabel="Previous day">
          <ThemedText type="smallBold">‹</ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setPickerOpen(true)}
          style={styles.dateBlock}
          accessibilityLabel="Choose date">
          <AppIcons.NavigationCalendar size={18} color={colors.primaryLight} />
          <ThemedText type="smallBold">{isToday ? `Today · ${value}` : value}</ThemedText>
        </Pressable>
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
      {pickerOpen && Platform.OS === 'web' ? (
        <input
          type="date"
          value={value}
          onChange={(event) => {
            const nextValue = event.currentTarget.value;
            if (nextValue) {
              onChange(nextValue);
            }
            setPickerOpen(false);
          }}
          style={{
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderStyle: 'solid',
            borderRadius: radii.md,
            padding: spacing.sm,
            fontSize: 16,
          }}
        />
      ) : null}
      {pickerOpen && Platform.OS !== 'web' ? (
        <DateTimePicker
          value={new Date(zonedLocalInputToIso(`${value}T12:00`, timeZone))}
          mode="date"
          timeZoneName={timeZone}
          presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
          themeVariant="dark"
          accentColor={colors.primary}
          onValueChange={(_event, selectedDate) => {
            setPickerOpen(Platform.OS === 'ios');
            onChange(localDateInTimeZone(selectedDate, timeZone));
          }}
          onDismiss={() => setPickerOpen(false)}
        />
      ) : null}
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
