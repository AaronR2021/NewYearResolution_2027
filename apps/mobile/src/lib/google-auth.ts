import { FunctionsHttpError } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export function getAuthRedirectUrl(): string {
  return Linking.createURL('auth/callback');
}

function readAuthParams(url: string): URLSearchParams {
  const parsed = new URL(url);
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  const queryParams = parsed.searchParams;
  const merged = new URLSearchParams(hashParams);
  queryParams.forEach((value, key) => {
    merged.set(key, value);
  });
  return merged;
}

export async function createSessionFromUrl(url: string): Promise<void> {
  const params = readAuthParams(url);
  const errorDescription = params.get('error_description') ?? params.get('error');
  if (errorDescription) {
    throw new Error(errorDescription);
  }

  const code = params.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      throw error;
    }
    return;
  }

  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) {
      throw error;
    }
    return;
  }

  throw new Error('Google sign-in did not return a session.');
}

export async function signInWithGoogle(): Promise<'signed-in' | 'cancelled'> {
  const redirectTo = getAuthRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    throw error;
  }
  if (!data.url) {
    throw new Error('Google sign-in could not start.');
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') {
    return 'cancelled';
  }

  await createSessionFromUrl(result.url);
  return 'signed-in';
}

async function readFunctionError(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    const body = await error.context.json().catch(() => null);
    if (body && typeof body === 'object' && 'error' in body && body.error) {
      return String(body.error);
    }
  }

  return error instanceof Error ? error.message : 'Owner profile could not be created.';
}

export async function provisionOwnerProfile(): Promise<void> {
  const { data, error } = await supabase.functions.invoke('provision-owner-profile');
  if (error) {
    throw new Error(await readFunctionError(error));
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }
}
