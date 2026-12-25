import type { JourneyVideo } from '@lifeos/shared-types';
import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import { deleteJourneyVideo, listJourneyVideos, saveJourneyVideo } from '@/lib/journey-videos';

type JourneySectionProps = {
  userId: string;
};

export function JourneySection({ userId }: JourneySectionProps) {
  const [videos, setVideos] = useState<JourneyVideo[]>([]);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setVideos(await listJourneyVideos(userId));
  }, [userId]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const nextVideos = await listJourneyVideos(userId);
        if (isMounted) {
          setVideos(nextVideos);
          setYoutubeUrl('');
          setSavedMessage(null);
          setError(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load journey videos.');
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const persist = async () => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await saveJourneyVideo({
        userId,
        youtubeUrl,
      });
      setYoutubeUrl('');
      await refresh();
      setSavedMessage('YouTube link saved.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the YouTube link.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeVideo = async (videoId: string) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await deleteJourneyVideo(userId, videoId);
      await refresh();
      setSavedMessage('YouTube link removed.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove the YouTube link.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      title="Timeline"
      subtitle="Add a YouTube link. The website shows the title and thumbnail."
      icon={<AppIcons.Learning size={22} color={colors.primaryLight} />}
      image={photos.career}>
      <View style={styles.saveRow}>
        <TextInput
          value={youtubeUrl}
          onChangeText={setYoutubeUrl}
          placeholder="YouTube link"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isSaving}
          style={[styles.input, styles.flex]}
        />
        <SubmitButton
          label="Add"
          saving={isSaving}
          disabled={!youtubeUrl.trim()}
          onPress={() => void persist()}
        />
      </View>
      {videos.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No YouTube links saved yet.
        </ThemedText>
      ) : (
        videos.map((video) => (
          <View key={video.id} style={styles.videoRow}>
            <Image source={{ uri: video.thumbnail_url }} style={styles.thumbnail} contentFit="cover" />
            <ThemedText type="smallBold" style={styles.videoTitle}>
              {video.title}
            </ThemedText>
            <Pressable disabled={isSaving} onPress={() => void removeVideo(video.id)}>
              <ThemedText type="small" themeColor="lavender">
                Delete
              </ThemedText>
            </Pressable>
          </View>
        ))
      )}
      {savedMessage ? (
        <ThemedText type="small" themeColor="lavender">
          {savedMessage}
        </ThemedText>
      ) : null}
      {error ? (
        <ThemedText type="small" themeColor="lavender">
          {error}
        </ThemedText>
      ) : null}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  saveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  input: {
    color: colors.text,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
  },
  videoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  thumbnail: {
    width: 72,
    height: 40,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
  },
  videoTitle: {
    flex: 1,
    minWidth: 0,
  },
});
