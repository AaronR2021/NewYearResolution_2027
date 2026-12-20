import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Redirect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { createSessionFromUrl } from '@/lib/google-auth';

WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackScreen() {
  const url = Linking.useLinkingURL();
  const [error, setError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    const complete = async () => {
      if (!url) {
        return;
      }

      try {
        await createSessionFromUrl(url);
        setIsComplete(true);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Google sign-in failed.');
      }
    };

    void complete();
  }, [url]);

  if (isComplete) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText themeColor="textSecondary">
        {error ?? 'Completing Google sign-in…'}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
});
