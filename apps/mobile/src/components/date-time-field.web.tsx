import { isoToZonedLocalInput, zonedLocalInputToIso } from '@lifeos/shared-utils';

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

export function DateTimeField({
  label,
  value,
  timeZone,
  mode = 'datetime',
  onChange,
}: DateTimeFieldProps) {
  const inputValue = mode === 'date' ? value : isoToZonedLocalInput(value, timeZone);

  return (
    <>
      <ThemedText type="smallBold">{label}</ThemedText>
      <input
        type={mode === 'date' ? 'date' : 'datetime-local'}
        value={inputValue}
        onChange={(event) => {
          const nextValue = event.currentTarget.value;
          if (!nextValue) {
            return;
          }
          onChange(mode === 'date' ? nextValue : zonedLocalInputToIso(nextValue, timeZone));
        }}
        style={{
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderStyle: 'solid',
          borderRadius: Radii.card,
          padding: Spacing.three,
          fontSize: 16,
        }}
      />
    </>
  );
}
