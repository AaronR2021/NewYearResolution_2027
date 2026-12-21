import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { provisionOwnerProfile, signInWithGoogle } from '@/lib/google-auth';
import { supabase } from '@/lib/supabase';

export type OwnerProfile = {
  id: string;
  email: string;
  name: string | null;
  timezone: string;
};

type AuthContextValue = {
  session: Session | null;
  profile: OwnerProfile | null;
  isLoading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadOwnerProfile(userId: string): Promise<OwnerProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, name, timezone')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function ensureOwnerProfile(session: Session): Promise<OwnerProfile> {
  const existing = await loadOwnerProfile(session.user.id);
  if (existing) {
    return existing;
  }

  await provisionOwnerProfile();
  const created = await loadOwnerProfile(session.user.id);
  if (!created) {
    throw new Error('Owner profile could not be created.');
  }
  return created;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<OwnerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applySession = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);

    if (!nextSession) {
      setProfile(null);
      return;
    }

    const nextProfile = await ensureOwnerProfile(nextSession);
    setProfile(nextProfile);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      try {
        let sessionResult = await supabase.auth.getSession();
        if (sessionResult.error) {
          sessionResult = await supabase.auth.getSession();
        }
        if (sessionResult.error) {
          throw sessionResult.error;
        }
        if (isMounted) {
          await applySession(sessionResult.data.session);
        }
      } catch (caught) {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : 'Could not restore the session.');
          setSession(null);
          setProfile(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void bootstrap();

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void applySession(nextSession).catch(async (caught) => {
        setError(caught instanceof Error ? caught.message : 'Owner access is closed.');
        await supabase.auth.signOut();
        setSession(null);
        setProfile(null);
      });
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, [applySession]);

  const signIn = useCallback(async () => {
    setError(null);
    const result = await signInWithGoogle();
    if (result === 'cancelled') {
      return;
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      throw signOutError;
    }
    setSession(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      profile,
      isLoading,
      error,
      signIn,
      signOut,
    }),
    [session, profile, isLoading, error, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return value;
}
