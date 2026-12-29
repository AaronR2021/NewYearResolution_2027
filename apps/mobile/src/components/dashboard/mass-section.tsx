import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { ThemedText } from '@/components/themed-text';
import { colors } from '@/constants/tokens';

export function MassSection() {
  return (
    <SectionCard
      cardId="mass"
      title="attend mass at 6pm"
      subtitle="Saturday"
      highlighted
      icon={<AppIcons.Learning size={22} color={colors.accent} />}
      image={photos.habits}>
      <ThemedText type="smallBold" style={{ color: colors.accent }}>
        attend mass at 6pm
      </ThemedText>
    </SectionCard>
  );
}
