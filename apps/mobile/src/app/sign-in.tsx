import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBranding } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { colors } from '@/constants/tokens';
import { useAuth } from '@/providers/auth-provider';

export default function SignInScreen() {
  const { signIn, error } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const onPress = async () => {
    setIsSubmitting(true);
    setLocalError(null);
    try {
      await signIn();
    } catch (caught) {
      setLocalError(caught instanceof Error ? caught.message : 'Google sign-in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Image source={photos.signIn} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={styles.scrim} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.heroSection}>
          <AppBranding.LogoPrimary width={220} height={76} />
          <ThemedText type="subtitle">Begin the day</ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.subtitle}>
            Sign in to record sleep, training, habits, and the work that matters.
          </ThemedText>
        </View>

        <Pressable
          onPress={() => void onPress()}
          disabled={isSubmitting}
          style={[styles.button, isSubmitting && styles.buttonDisabled]}>
          <ThemedText type="smallBold">
            {isSubmitting ? 'Opening Google…' : 'Continue with Google'}
          </ThemedText>
        </Pressable>

        {localError || error ? (
          <ThemedText type="small" themeColor="lavender">
            {localError ?? error}
          </ThemedText>
        ) : null}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 15, 26, 0.46)',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.five,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: Spacing.four,
  },
  heroSection: {
    gap: Spacing.two,
  },
  subtitle: {
    maxWidth: 520,
  },
  button: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Radii.card,
    backgroundColor: colors.primary,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
