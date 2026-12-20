import { localDateInTimeZone } from '@lifeos/shared-utils';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBranding, AppIcons } from '@/asset-registry';
import { ActivitySection } from '@/components/dashboard/activity-section';
import { DateBar } from '@/components/dashboard/date-bar';
import { GymSection } from '@/components/dashboard/gym-section';
import { HabitsSection } from '@/components/dashboard/habits-section';
import { SleepSection } from '@/components/dashboard/sleep-section';
import { WorkoutSection } from '@/components/dashboard/workout-section';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth } from '@/constants/theme';
import { colors, spacing } from '@/constants/tokens';
import { useAuth } from '@/providers/auth-provider';

export default function HomeScreen() {
  const { session, profile, signOut } = useAuth();
  const timeZone = profile?.timezone ?? 'Asia/Kolkata';
  const userId = session?.user.id;
  const today = useMemo(() => localDateInTimeZone(new Date(), timeZone), [timeZone]);
  const [activityDate, setActivityDate] = useState(today);

  if (!userId) {
    return null;
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <AppBranding.LogoPrimary width={148} height={51} />
            <Pressable onPress={() => void signOut()} style={styles.signOut}>
              <AppIcons.Profile size={20} color={colors.primaryLight} />
              <ThemedText type="small">Sign out</ThemedText>
            </Pressable>
          </View>

          <ThemedText type="subtitle">Today</ThemedText>
          <ThemedText themeColor="textSecondary">
            Tap once to save. Missing records stay not recorded.
          </ThemedText>

          <DateBar value={activityDate} today={today} timeZone={timeZone} onChange={setActivityDate} />

          <SleepSection userId={userId} timeZone={timeZone} />
          <WorkoutSection userId={userId} activityDate={activityDate} />
          <HabitsSection userId={userId} activityDate={activityDate} />
          <GymSection userId={userId} timeZone={timeZone} activityDate={activityDate} />
          <ActivitySection userId={userId} workstream="career" activityDate={activityDate} timeZone={timeZone} />
          <ActivitySection userId={userId} workstream="startup" activityDate={activityDate} timeZone={timeZone} />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  header: {
    paddingTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
