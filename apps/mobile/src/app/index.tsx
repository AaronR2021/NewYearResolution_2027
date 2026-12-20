import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Radii, Spacing } from '@/constants/theme';

const modules = [
  { title: 'Sleep', detail: 'Bedtime and wake-up check-ins will live here.' },
  { title: 'Morning workout', detail: 'Daily completion status will live here.' },
  { title: 'Career and Startup', detail: 'Activity tracking will live here.' },
  { title: 'Habits and gym', detail: 'Habits, attendance, and progress photos will live here.' },
] as const;

export default function HomeScreen() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.heroSection}>
          <ThemedText type="small" themeColor="lavender">
            Personal operating system
          </ThemedText>
          <ThemedText type="title" style={styles.title}>
            Life OS
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.subtitle}>
            Record daily activity and long-term progress. Product modules are not implemented
            yet.
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.cardList}>
          {modules.map((module) => (
            <ThemedView key={module.title} type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold">{module.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {module.detail}
              </ThemedText>
            </ThemedView>
          ))}
        </ThemedView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: Spacing.four,
  },
  heroSection: {
    gap: Spacing.two,
    paddingTop: Spacing.five,
  },
  title: {
    textAlign: 'left',
  },
  subtitle: {
    maxWidth: 520,
  },
  cardList: {
    gap: Spacing.three,
  },
  card: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: '#2E2540',
  },
});
