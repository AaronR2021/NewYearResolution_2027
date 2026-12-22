import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';

type SubmitButtonProps = {
  label: string;
  savingLabel?: string;
  disabled?: boolean;
  saving?: boolean;
  onPress: () => void;
};

export function SubmitButton({
  label,
  savingLabel = 'Saving…',
  disabled,
  saving,
  onPress,
}: SubmitButtonProps) {
  const isDisabled = Boolean(disabled || saving);

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={[styles.button, isDisabled && styles.disabled]}>
      <ThemedText type="smallBold">{saving ? savingLabel : label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
  },
  disabled: {
    opacity: 0.6,
  },
});
