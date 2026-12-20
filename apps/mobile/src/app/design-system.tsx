import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppBackgrounds,
  AppBranding,
  AppIcons,
  AppIllustrations,
  AppProgress,
  AppReference,
} from '@/asset-registry';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  colors,
  iconSizes,
  illustrationSizes,
  radii,
  shadows,
  spacing,
  typography,
} from '@/constants/tokens';

export default function DesignSystemScreen() {
  const insets = useSafeAreaInsets();

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}>
        <ThemedText type="small" themeColor="lavender">
          Development preview
        </ThemedText>
        <ThemedText type="title">Life OS design system</ThemedText>
        <ThemedText themeColor="textSecondary">
          Visual verification for branding, tokens, icons, illustrations, and backgrounds.
        </ThemedText>

        <Section title="Brand">
          <View style={styles.row}>
            <AppBranding.LogoPrimary width={220} height={76} />
            <AppBranding.AppIcon width={72} height={72} />
          </View>
          <View style={styles.row}>
            <AppBranding.LogoPrimary width={140} height={48} />
            <AppBranding.AppIcon width={40} height={40} />
          </View>
        </Section>

        <Section title="Colour palette">
          <View style={styles.swatchGrid}>
            {Object.entries(colors).map(([name, value]) => (
              <View key={name} style={styles.swatchCard}>
                <View style={[styles.swatch, { backgroundColor: value }]} />
                <ThemedText type="smallBold">{name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {value}
                </ThemedText>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Typography">
          <ThemedText style={typography.display}>Display</ThemedText>
          <ThemedText style={typography.title}>Title</ThemedText>
          <ThemedText style={typography.subtitle}>Subtitle</ThemedText>
          <ThemedText style={typography.body}>Body text for daily records.</ThemedText>
          <ThemedText style={typography.caption} themeColor="textSecondary">
            Caption and supporting labels
          </ThemedText>
        </Section>

        <Section title="Buttons and status chips">
          <View style={styles.row}>
            <Pressable style={styles.primaryButton}>
              <ThemedText type="smallBold">Primary action</ThemedText>
            </Pressable>
            <Pressable style={styles.secondaryButton}>
              <ThemedText type="smallBold">Secondary</ThemedText>
            </Pressable>
          </View>
          <View style={styles.row}>
            <Chip label="Completed" color={colors.success} />
            <Chip label="Not completed" color={colors.error} />
            <Chip label="Not recorded" color={colors.textMuted} />
            <Chip label="In progress" color={colors.secondary} />
          </View>
        </Section>

        <Section title="Cards and surfaces">
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <ThemedText type="smallBold">Surface</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Default card surface
            </ThemedText>
          </View>
          <View style={[styles.card, styles.elevated, { backgroundColor: colors.surfaceElevated }]}>
            <ThemedText type="smallBold">Elevated surface</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Raised panel with shadow
            </ThemedText>
          </View>
        </Section>

        <Section title="Navigation icons">
          <IconRow
            items={[
              ['Home', AppIcons.Home],
              ['Track', AppIcons.Track],
              ['Progress', AppIcons.Progress],
              ['Reports', AppIcons.Reports],
              ['Profile', AppIcons.Profile],
              ['Settings', AppIcons.Settings],
            ]}
          />
          <IconRow
            size={iconSizes.lg}
            items={[
              ['Home', AppIcons.Home],
              ['Track', AppIcons.Track],
              ['Progress', AppIcons.Progress],
            ]}
          />
        </Section>

        <Section title="Life dimensions">
          <View style={styles.illustrationGrid}>
            <AppIllustrations.Body {...illustrationSizes.dimension} />
            <AppIllustrations.Work {...illustrationSizes.dimension} />
            <AppIllustrations.Startup {...illustrationSizes.dimension} />
            <AppIllustrations.Mind {...illustrationSizes.dimension} />
            <AppIllustrations.Soul {...illustrationSizes.dimension} />
          </View>
        </Section>

        <Section title="Activity and tracking icons">
          <IconRow
            items={[
              ['Sleep', AppIcons.ActivitiesSleep],
              ['Workout', AppIcons.MorningWorkout],
              ['Career', AppIcons.Career],
              ['Startup', AppIcons.ActivitiesStartup],
              ['Gym', AppIcons.ActivitiesGym],
              ['Habit', AppIcons.HabitsHabit],
              ['Klimless', AppIcons.Klimless],
              ['Photo', AppIcons.ProgressPhoto],
            ]}
          />
        </Section>

        <Section title="Empty states">
          <View style={styles.illustrationGrid}>
            <AppIllustrations.Sleep {...illustrationSizes.empty} />
            <AppIllustrations.Gym {...illustrationSizes.empty} />
            <AppIllustrations.Habits {...illustrationSizes.empty} />
            <AppIllustrations.Activities {...illustrationSizes.empty} />
          </View>
        </Section>

        <Section title="Backgrounds and gradients">
          <View style={styles.row}>
            <AppBackgrounds.Journey {...illustrationSizes.wallpaper} />
            <AppBackgrounds.GradientsPurple {...illustrationSizes.wallpaper} />
            <AppBackgrounds.GradientsTeal {...illustrationSizes.wallpaper} />
          </View>
          <AppBackgrounds.Mountains {...illustrationSizes.banner} />
          <AppReference.AssetBoardPart01 {...illustrationSizes.reference} />
        </Section>

        <Section title="Achievement badges">
          <View style={styles.row}>
            <AppIllustrations.Streak3 {...illustrationSizes.badge} />
            <AppIllustrations.Streak7 {...illustrationSizes.badge} />
            <AppIllustrations.Streak30 {...illustrationSizes.badge} />
            <AppIllustrations.Consistency {...illustrationSizes.badge} />
            <AppIllustrations.Growth {...illustrationSizes.badge} />
          </View>
        </Section>

        <Section title="Progress rings">
          <View style={styles.row}>
            <AppProgress.Ring25 {...illustrationSizes.ring} />
            <AppProgress.Ring50 {...illustrationSizes.ring} />
            <AppProgress.Ring75 {...illustrationSizes.ring} />
            <AppProgress.Ring90 {...illustrationSizes.ring} />
          </View>
        </Section>
      </ScrollView>
    </ThemedView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">{title}</ThemedText>
      {children}
    </View>
  );
}

function Chip({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.chip, { borderColor: color }]}>
      <ThemedText type="small" style={{ color }}>
        {label}
      </ThemedText>
    </View>
  );
}

function IconRow({
  items,
  size = iconSizes.md,
}: {
  items: [string, typeof AppIcons.Home][];
  size?: number;
}) {
  return (
    <View style={styles.iconGrid}>
      {items.map(([label, Icon]) => (
        <View key={label} style={styles.iconItem}>
          <Icon size={size} color={colors.primaryLight} />
          <ThemedText type="small" themeColor="textSecondary">
            {label}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    alignItems: 'center',
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatchCard: {
    width: 104,
    gap: spacing.xs,
  },
  swatch: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  secondaryButton: {
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  elevated: {
    ...shadows.card,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  iconItem: {
    width: 72,
    alignItems: 'center',
    gap: spacing.xs,
  },
  illustrationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
