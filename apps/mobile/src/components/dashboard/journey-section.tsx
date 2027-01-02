import type { JourneyVideo } from '@lifeos/shared-types';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AppIcons } from '@/asset-registry';
import { photos } from '@/lib/photography';
import { SectionCard } from '@/components/dashboard/section-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { ThemedText } from '@/components/themed-text';
import { colors, radii, spacing } from '@/constants/tokens';
import {
  deleteJourneyVideo,
  listJourneyVideos,
  saveJourneyImage,
  saveJourneyNote,
  saveJourneyVideo,
} from '@/lib/journey-videos';

type JourneySectionProps = {
  userId: string;
};

type PickedImage = {
  uri: string;
  width?: number | null;
  height?: number | null;
};

export function JourneySection({ userId }: JourneySectionProps) {
  const [videos, setVideos] = useState<JourneyVideo[]>([]);
  const [linkUrl, setLinkUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteBody, setNoteBody] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [expandedNoteIds, setExpandedNoteIds] = useState<string[]>([]);
  const [imageTitle, setImageTitle] = useState('');
  const [pickedImage, setPickedImage] = useState<PickedImage | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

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
          setLinkUrl('');
          setSavedMessage(null);
          setError(null);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not load links.');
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
        url: linkUrl,
      });
      setLinkUrl('');
      await refresh();
      setSavedMessage('Link saved.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the link.');
    } finally {
      setIsSaving(false);
    }
  };

  const openTimelineItem = async (video: JourneyVideo) => {
    if (video.source === 'image' || video.source === 'note') {
      return;
    }

    setError(null);
    try {
      await Linking.openURL(video.youtube_url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not open the link.');
    }
  };

  const removeVideo = async (video: JourneyVideo) => {
    setIsSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await deleteJourneyVideo(userId, video.id, video.storage_path);
      await refresh();
      setSavedMessage(
        video.source === 'image' ? 'Image removed.' : video.source === 'note' ? 'Note removed.' : 'Link removed.',
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove the item.');
    } finally {
      setIsSaving(false);
    }
  };

  const closeUpload = () => {
    if (isSaving) {
      return;
    }
    setUploadOpen(false);
    setImageTitle('');
    setPickedImage(null);
    setUploadError(null);
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setUploadError('Photo library permission is required to upload an image.');
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (picked.canceled || !picked.assets[0]) {
      return;
    }

    setPickedImage({
      uri: picked.assets[0].uri,
      width: picked.assets[0].width,
      height: picked.assets[0].height,
    });
    setUploadError(null);
  };

  const saveImage = async () => {
    if (!pickedImage || !imageTitle.trim()) {
      return;
    }

    setIsSaving(true);
    setUploadError(null);
    setError(null);
    setSavedMessage(null);
    try {
      await saveJourneyImage({
        userId,
        title: imageTitle,
        uri: pickedImage.uri,
        width: pickedImage.width,
        height: pickedImage.height,
      });
      await refresh();
      setSavedMessage('Image saved.');
      setUploadOpen(false);
      setImageTitle('');
      setPickedImage(null);
    } catch (caught) {
      setUploadError(caught instanceof Error ? caught.message : 'Could not save the image.');
    } finally {
      setIsSaving(false);
    }
  };

  const closeNotes = () => {
    if (isSaving) {
      return;
    }
    setNotesOpen(false);
    setNoteBody('');
    setNoteError(null);
  };

  const saveNote = async () => {
    if (!noteBody.trim()) {
      return;
    }

    setIsSaving(true);
    setNoteError(null);
    setError(null);
    setSavedMessage(null);
    try {
      await saveJourneyNote({
        userId,
        body: noteBody,
      });
      await refresh();
      setSavedMessage('Note saved.');
      setNotesOpen(false);
      setNoteBody('');
    } catch (caught) {
      setNoteError(caught instanceof Error ? caught.message : 'Could not save the note.');
    } finally {
      setIsSaving(false);
    }
  };

  const canSaveImage = Boolean(imageTitle.trim() && pickedImage) && !isSaving;
  const canSaveNote = Boolean(noteBody.trim()) && !isSaving;

  return (
    <SectionCard
      cardId="journey"
      title="Timeline"
      subtitle="Add a YouTube or Substack link, upload an image, or write a note."
      icon={<AppIcons.Learning size={22} color={colors.primaryLight} />}
      image={photos.career}>
      <View style={styles.saveRow}>
        <TextInput
          value={linkUrl}
          onChangeText={setLinkUrl}
          placeholder="YouTube or Substack link"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isSaving}
          style={[styles.input, styles.flex]}
        />
        <SubmitButton
          label="Add"
          saving={isSaving}
          disabled={!linkUrl.trim()}
          onPress={() => void persist()}
        />
      </View>
      <View style={styles.actionRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Upload timeline image"
          disabled={isSaving}
          onPress={() => {
            setUploadError(null);
            setUploadOpen(true);
          }}
          style={[styles.actionPill, isSaving && styles.disabled]}>
          <AppIcons.ProgressPhoto size={16} color={colors.primaryLight} />
          <ThemedText type="smallBold">Upload image</ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add timeline note"
          disabled={isSaving}
          onPress={() => {
            setNoteError(null);
            setNotesOpen(true);
          }}
          style={[styles.actionPill, isSaving && styles.disabled]}>
          <ThemedText type="smallBold">Notes</ThemedText>
        </Pressable>
      </View>
      {videos.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No items saved yet.
        </ThemedText>
      ) : (
        videos.map((video) => {
          const isNote = video.source === 'note';
          const canOpen = video.source !== 'image' && !isNote;
          const noteText = video.body?.trim() || video.title;
          const noteExpanded = expandedNoteIds.includes(video.id);
          const noteLong = noteText.length > 180;
          const itemBody = isNote ? (
            <View style={styles.noteBody}>
              <ThemedText type="smallBold">Note</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {noteLong && !noteExpanded ? `${noteText.slice(0, 180).trimEnd()}...` : noteText}
              </ThemedText>
              {noteLong ? (
                <Pressable
                  onPress={() =>
                    setExpandedNoteIds((current) =>
                      current.includes(video.id)
                        ? current.filter((id) => id !== video.id)
                        : [...current, video.id],
                    )
                  }>
                  <ThemedText type="small" themeColor="lavender">
                    {noteExpanded ? 'Show less' : 'Show more'}
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <>
              <Image source={{ uri: video.thumbnail_url }} style={styles.thumbnail} contentFit="cover" />
              <ThemedText type="smallBold" style={styles.videoTitle}>
                {video.title}
              </ThemedText>
            </>
          );

          return (
            <View key={video.id} style={[styles.videoRow, isNote && styles.noteRow]}>
              {canOpen ? (
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`Open ${video.title}`}
                  disabled={isSaving}
                  onPress={() => void openTimelineItem(video)}
                  style={styles.videoMain}>
                  {itemBody}
                </Pressable>
              ) : (
                <View style={styles.videoMain}>{itemBody}</View>
              )}
              <Pressable disabled={isSaving} onPress={() => void removeVideo(video)}>
                <ThemedText type="small" themeColor="lavender">
                  Delete
                </ThemedText>
              </Pressable>
            </View>
          );
        })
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

      <Modal visible={notesOpen} transparent animationType="fade" onRequestClose={closeNotes}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.backdrop} onPress={closeNotes} />
          <View style={styles.sheet}>
            <ThemedText type="smallBold">Notes</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Write a note for the timeline. Save stays unavailable until there is text.
            </ThemedText>
            <TextInput
              value={noteBody}
              onChangeText={setNoteBody}
              placeholder="Write a note"
              placeholderTextColor={colors.textMuted}
              editable={!isSaving}
              multiline
              textAlignVertical="top"
              style={[styles.input, styles.noteInput]}
            />
            {noteError ? (
              <ThemedText type="small" themeColor="lavender">
                {noteError}
              </ThemedText>
            ) : null}
            <SubmitButton
              label="Save"
              saving={isSaving}
              disabled={!canSaveNote}
              onPress={() => void saveNote()}
            />
            <Pressable onPress={closeNotes} style={styles.closeButton}>
              <ThemedText type="smallBold">Close</ThemedText>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={uploadOpen} transparent animationType="fade" onRequestClose={closeUpload}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.backdrop} onPress={closeUpload} />
          <View style={styles.sheet}>
            <ThemedText type="smallBold">Upload image</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Add a title and choose an image. Save stays unavailable until both are done.
            </ThemedText>
            <TextInput
              value={imageTitle}
              onChangeText={setImageTitle}
              placeholder="Title"
              placeholderTextColor={colors.textMuted}
              editable={!isSaving}
              style={styles.input}
            />
            <Pressable
              disabled={isSaving}
              onPress={() => void pickImage()}
              style={[styles.pickButton, isSaving && styles.disabled]}>
              <ThemedText type="smallBold">
                {pickedImage ? 'Choose a different image' : 'Choose image'}
              </ThemedText>
            </Pressable>
            {pickedImage ? (
              <Image source={{ uri: pickedImage.uri }} style={styles.preview} contentFit="cover" />
            ) : null}
            {uploadError ? (
              <ThemedText type="small" themeColor="lavender">
                {uploadError}
              </ThemedText>
            ) : null}
            <SubmitButton
              label="Save"
              saving={isSaving}
              disabled={!canSaveImage}
              onPress={() => void saveImage()}
            />
            <Pressable onPress={closeUpload} style={styles.closeButton}>
              <ThemedText type="smallBold">Close</ThemedText>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceElevated,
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
  videoMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  noteRow: {
    alignItems: 'flex-start',
  },
  noteBody: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  noteInput: {
    minHeight: 140,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.md,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 15, 26, 0.72)',
  },
  sheet: {
    gap: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
  },
  pickButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    minHeight: 44,
  },
  preview: {
    width: '100%',
    height: 160,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    minHeight: 44,
  },
  disabled: {
    opacity: 0.6,
  },
});
