import { localDateInTimeZone } from '@lifeos/shared-utils';
import { dayCycleCountdownLabel } from '@/lib/day-cycle-countdown';
import { milestoneCountdownLabel } from '@/lib/milestone-countdown';
import { mentalEvolutionTasksForDate } from '@/lib/mental-evolution';
import { isSaturdayInTimeZone } from '@/lib/owner-weekday';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBranding, AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { ActivitySection } from '@/components/dashboard/activity-section';
import { BreakSection } from '@/components/dashboard/break-section';
import { GymSection } from '@/components/dashboard/gym-section';
import { JourneySection } from '@/components/dashboard/journey-section';
import { MassSection } from '@/components/dashboard/mass-section';
import { MentalEvolutionSection } from '@/components/dashboard/mental-evolution-section';
import { MorningRoutineSection } from '@/components/dashboard/morning-routine-section';
import { getMorningRoutine, isMorningRoutineDone } from '@/lib/morning-routine';
import { SectionJump, type DashboardSectionId } from '@/components/dashboard/section-jump';
import { CardTodosProvider } from '@/providers/card-todos-provider';
import { SleepSection } from '@/components/dashboard/sleep-section';
import { UpskillSection } from '@/components/dashboard/upskill-section';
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
  const [sectionFilter, setSectionFilter] = useState<DashboardSectionId>('all');
  const [routineRefreshKey, setRoutineRefreshKey] = useState(0);
  const [startupRefreshKey, setStartupRefreshKey] = useState(0);
  const [hideMorningRoutine, setHideMorningRoutine] = useState(false);
  const [morningRoutineReady, setMorningRoutineReady] = useState(false);
  const greeting = useMemo(() => greetingFor(timeZone), [timeZone]);
  const countdownLabel = useMemo(() => milestoneCountdownLabel(today), [today]);
  const [now, setNow] = useState(() => new Date());
  const dayCycleLabel = useMemo(() => dayCycleCountdownLabel(now, timeZone), [now, timeZone]);
  const isSaturday = useMemo(() => isSaturdayInTimeZone(now, timeZone), [now, timeZone]);
  const showMentalEvolution = useMemo(() => mentalEvolutionTasksForDate(today) !== null, [today]);
  const showMorningRoutine = morningRoutineReady && !hideMorningRoutine;

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 15000);

    return () => {
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let isMounted = true;

    const loadRoutineVisibility = async () => {
      try {
        const routine = await getMorningRoutine(userId, today);
        if (isMounted) {
          setHideMorningRoutine(isMorningRoutineDone(routine));
          setMorningRoutineReady(true);
        }
      } catch {
        if (isMounted) {
          setHideMorningRoutine(false);
          setMorningRoutineReady(true);
        }
      }
    };

    void loadRoutineVisibility();

    return () => {
      isMounted = false;
    };
  }, [routineRefreshKey, today, userId]);

  const visibleFilter =
    (isSaturday && sectionFilter === 'gym') ||
    (!isSaturday && sectionFilter === 'mass') ||
    (!showMentalEvolution && sectionFilter === 'mental') ||
    (!showMorningRoutine && sectionFilter === 'routine')
      ? 'all'
      : sectionFilter;
  const showSection = (section: DashboardSectionId) => {
    if (section === 'journey') {
      return visibleFilter === 'journey';
    }
    if (section === 'routine') {
      return showMorningRoutine && (visibleFilter === 'all' || visibleFilter === 'routine');
    }
    if (section === 'gym' && isSaturday) {
      return false;
    }
    if (section === 'mass') {
      return isSaturday && (visibleFilter === 'all' || visibleFilter === 'mass');
    }
    if (section === 'mental') {
      return showMentalEvolution && (visibleFilter === 'all' || visibleFilter === 'mental');
    }
    return visibleFilter === 'all' || visibleFilter === section;
  };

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
          <CardTodosProvider userId={userId} activityDate={today}>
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
                <ThemedText type="subtitle">{countdownLabel}</ThemedText>
                <ThemedText themeColor="textSecondary">{dayCycleLabel}</ThemedText>
              </View>
            </View>

            <SectionJump
              value={visibleFilter}
              onChange={setSectionFilter}
              isSaturday={isSaturday}
              showMentalEvolution={showMentalEvolution}
              showMorningRoutine={showMorningRoutine}
            />

            {showSection('mass') ? <MassSection /> : null}
            {showSection('sleep') ? (
              <SleepSection
                userId={userId}
                timeZone={timeZone}
                activityDate={today}
                onWakeSaved={() => setRoutineRefreshKey((current) => current + 1)}
              />
            ) : null}
            {showSection('routine') ? (
              <MorningRoutineSection
                userId={userId}
                timeZone={timeZone}
                activityDate={today}
                refreshKey={routineRefreshKey}
                onEnded={() => setStartupRefreshKey((current) => current + 1)}
                onChanged={() => setRoutineRefreshKey((current) => current + 1)}
              />
            ) : null}
            {showSection('startup') ? (
              <ActivitySection
                userId={userId}
                workstream="startup"
                activityDate={today}
                timeZone={timeZone}
                refreshKey={startupRefreshKey}
              />
            ) : null}
            {showSection('workout') ? <WorkoutSection userId={userId} activityDate={today} /> : null}
            {showSection('upskill') ? (
              <UpskillSection userId={userId} activityDate={today} />
            ) : null}
            {showSection('career') ? (
              <ActivitySection userId={userId} workstream="career" activityDate={today} timeZone={timeZone} />
            ) : null}
            {showSection('journey') ? <JourneySection userId={userId} /> : null}
            {showSection('break') ? (
              <BreakSection userId={userId} timeZone={timeZone} activityDate={today} />
            ) : null}
            {showSection('gym') ? (
              <GymSection userId={userId} activityDate={today} />
            ) : null}
            {showSection('mental') ? (
              <MentalEvolutionSection userId={userId} activityDate={today} />
            ) : null}
            </ScrollView>
          </CardTodosProvider>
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
