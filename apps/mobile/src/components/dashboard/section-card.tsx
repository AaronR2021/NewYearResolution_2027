import type { CardTodoId } from '@lifeos/shared-types';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { CardTodoActions } from '@/components/dashboard/card-todo-actions';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';

type SectionCardProps = {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  image?: number;
  highlighted?: boolean;
  cardId?: CardTodoId;
  children: ReactNode;
};

export function SectionCard({
  title,
  subtitle,
  icon,
  image,
  highlighted = false,
  cardId,
  children,
}: SectionCardProps) {
  const header = (
    <>
      <View style={styles.iconWrap}>{icon}</View>
      <View style={styles.headerText}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="small" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {cardId ? <CardTodoActions cardId={cardId} cardTitle={title} /> : null}
    </>
  );

  return (
    <View style={[styles.card, highlighted && styles.highlighted]}>
      {image ? (
        <View style={styles.banner}>
          <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={styles.scrim} />
          <View style={styles.bannerHeader}>{header}</View>
        </View>
      ) : (
        <View style={styles.header}>{header}</View>
      )}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  highlighted: {
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceElevated,
  },
  banner: {
    height: 132,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 15, 26, 0.42)',
  },
  bannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.88)',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  body: {
    gap: spacing.md,
    padding: spacing.md,
  },
});
