import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { colors } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';

export default function ExploreScreen() {
  const safeAreaInsets = useSafeAreaInsets();
  const theme = useTheme();
  const { profile, signOut } = useAuth();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      contentInset={insets}
      contentContainerStyle={styles.contentContainer}>
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Account</ThemedText>
        <ThemedText themeColor="textSecondary">
          Google is the only owner sign-in method. Daily recording is available on the Home dashboard.
        </ThemedText>
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">Signed in</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {profile?.email ?? 'Owner profile unavailable'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Timezone {profile?.timezone ?? 'Asia/Kolkata'}
          </ThemedText>
        </ThemedView>
        <Pressable onPress={() => void signOut()} style={styles.signOutButton}>
          <ThemedText type="smallBold">Sign out</ThemedText>
        </Pressable>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  container: {
    maxWidth: MaxContentWidth,
    flexGrow: 1,
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
  },
  card: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  signOutButton: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
