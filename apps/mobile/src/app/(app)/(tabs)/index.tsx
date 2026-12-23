import { localDateInTimeZone } from '@lifeos/shared-utils';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBranding, AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { ActivitySection } from '@/components/dashboard/activity-section';
import { BreakSection } from '@/components/dashboard/break-section';
import { DateBar } from '@/components/dashboard/date-bar';
import { GymSection } from '@/components/dashboard/gym-section';
import { HabitsSection } from '@/components/dashboard/habits-section';
import { SectionJump, type DashboardSectionId } from '@/components/dashboard/section-jump';
import { SleepSection } from '@/components/dashboard/sleep-section';
import { WorkoutSection } from '@/components/dashboard/workout-section';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth } from '@/constants/theme';
import { colors, radii, spacing } from '@/constants/tokens';
import { useAuth } from '@/providers/auth-provider';

function greetingFor(timeZone: string): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hour12: false,
      timeZone,
    }).format(new Date()),
  );

  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

export default function HomeScreen() {
  const { session, profile, signOut } = useAuth();
  const timeZone = profile?.timezone ?? 'Asia/Kolkata';
  const userId = session?.user.id;
  const today = useMemo(() => localDateInTimeZone(new Date(), timeZone), [timeZone]);
  const [activityDate, setActivityDate] = useState(today);
  const [sectionFilter, setSectionFilter] = useState<DashboardSectionId>('all');
  const greeting = useMemo(() => greetingFor(timeZone), [timeZone]);
  const showSection = (section: DashboardSectionId) =>
    sectionFilter === 'all' || sectionFilter === section;

  if (!userId) {
    return (
      <ThemedView style={styles.screen}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedText themeColor="textSecondary">Opening Life OS…</ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.safeArea}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets>
            <View style={styles.hero}>
              <Image source={photos.today} style={StyleSheet.absoluteFill} contentFit="cover" />
              <View style={styles.heroScrim} />
              <View style={styles.header}>
                <AppBranding.LogoPrimary width={132} height={46} />
                <Pressable onPress={() => void signOut()} style={styles.signOut}>
                  <AppIcons.Profile size={20} color={colors.primaryLight} />
                  <ThemedText type="small">Sign out</ThemedText>
                </Pressable>
              </View>
              <View style={styles.heroCopy}>
                <ThemedText type="small" themeColor="lavender">
                  {greeting}
                </ThemedText>
                <ThemedText type="subtitle">Today</ThemedText>
                <ThemedText themeColor="textSecondary">Record the day while it is still yours.</ThemedText>
              </View>
            </View>

            <DateBar value={activityDate} today={today} timeZone={timeZone} onChange={setActivityDate} />
            <SectionJump value={sectionFilter} onChange={setSectionFilter} />

            {showSection('sleep') ? (
              <SleepSection userId={userId} timeZone={timeZone} activityDate={activityDate} />
            ) : null}
            {showSection('break') ? (
              <BreakSection userId={userId} timeZone={timeZone} activityDate={activityDate} />
            ) : null}
            {showSection('workout') ? <WorkoutSection userId={userId} activityDate={activityDate} /> : null}
            {showSection('habits') ? <HabitsSection userId={userId} activityDate={activityDate} /> : null}
            {showSection('gym') ? (
              <GymSection userId={userId} timeZone={timeZone} activityDate={activityDate} />
            ) : null}
            {showSection('career') ? (
              <ActivitySection userId={userId} workstream="career" activityDate={activityDate} timeZone={timeZone} />
            ) : null}
            {showSection('startup') ? (
              <ActivitySection userId={userId} workstream="startup" activityDate={activityDate} timeZone={timeZone} />
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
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
    paddingBottom: spacing.xxl + 160,
    gap: spacing.md,
  },
  hero: {
    marginHorizontal: -spacing.md,
    minHeight: 240,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
  },
  heroScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 15, 26, 0.38)',
  },
  header: {
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heroCopy: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.xs,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
