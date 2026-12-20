import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { localDateInTimeZone, zonedLocalInputToIso } from '@lifeos/shared-utils';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { colors } from '@/constants/tokens';

type DateTimeFieldProps = {
  label: string;
  value: string;
  timeZone: string;
  mode?: 'datetime' | 'date';
  onChange: (nextValue: string) => void;
};

function displayValue(value: string, timeZone: string, mode: 'datetime' | 'date'): string {
  if (mode === 'date') {
    return value;
  }

  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function pickerDate(value: string, timeZone: string, mode: 'datetime' | 'date'): Date {
  if (mode === 'date') {
    return new Date(zonedLocalInputToIso(`${value}T12:00`, timeZone));
  }

  return new Date(value);
}

export function DateTimeField({
  label,
  value,
  timeZone,
  mode = 'datetime',
  onChange,
}: DateTimeFieldProps) {
  const [open, setOpen] = useState(Platform.OS === 'ios');

  return (
    <>
      <ThemedText type="smallBold">{label}</ThemedText>
      {Platform.OS === 'android' ? (
        <Pressable onPress={() => setOpen(true)} style={styles.button}>
          <ThemedText>{displayValue(value, timeZone, mode)}</ThemedText>
        </Pressable>
      ) : null}
      {open ? (
        <DateTimePicker
          value={pickerDate(value, timeZone, mode)}
          mode={mode === 'date' ? 'date' : 'datetime'}
          timeZoneName={timeZone}
          presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
          themeVariant="dark"
          accentColor={colors.primary}
          onValueChange={(_event, selectedDate) => {
            setOpen(Platform.OS === 'ios');
            onChange(
              mode === 'date'
                ? localDateInTimeZone(selectedDate, timeZone)
                : selectedDate.toISOString(),
            );
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
