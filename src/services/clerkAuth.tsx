import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ClerkProvider,
  useUser as useClerkUser,
  useAuth as useClerkAuth,
  useClerk as useClerkInstance,
} from '@clerk/react';

export function isValidClerkPublishableKey(key: string): boolean {
  const cleaned = String(key || '').trim();
  return (
    cleaned.length > 10 &&
    (cleaned.startsWith('pk_test_') || cleaned.startsWith('pk_live_')) &&
    !cleaned.includes('...')
  );
}

export const CLERK_PUBLISHABLE_KEY = String(
  (import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY ||
    (import.meta as any).env?.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    (import.meta as any).env?.PUBLIC_CLERK_PUBLISHABLE_KEY ||
    ''
).trim();

export function isClerkConfigured(): boolean {
  return isValidClerkPublishableKey(CLERK_PUBLISHABLE_KEY);
}

export interface AppClerkUserShape {
  id: string;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  primaryEmailAddress: { emailAddress: string } | null;
  imageUrl: string;
  publicMetadata?: Record<string, unknown>;
}

interface AppAuthBridgeValue {
  clerkEnabled: boolean;
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  user: AppClerkUserShape | null;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AppAuthBridgeContext = createContext<AppAuthBridgeValue>({
  clerkEnabled: false,
  isLoaded: true,
  isSignedIn: false,
  userId: null,
  user: null,
  getToken: async () => null,
  signOut: async () => {},
});

function LiveClerkBridge({ children }: { children: React.ReactNode }) {
  const { isLoaded: userLoaded, isSignedIn: userSignedIn, user } = useClerkUser();
  const { isLoaded: authLoaded, userId, getToken } = useClerkAuth();
  const clerk = useClerkInstance();

  const stableGetToken = useCallback(async () => {
    try {
      return await getToken();
    } catch {
      return null;
    }
  }, [getToken]);

  const stableSignOut = useCallback(async () => {
    try {
      await clerk.signOut();
    } catch {
      // ignore signout error
    }
  }, [clerk]);

  const mappedUser: AppClerkUserShape | null = useMemo(
    () =>
      user
        ? {
            id: user.id,
            fullName: user.fullName,
            firstName: user.firstName,
            lastName: user.lastName,
            username: user.username,
            primaryEmailAddress: user.primaryEmailAddress
              ? { emailAddress: user.primaryEmailAddress.emailAddress }
              : null,
            imageUrl: user.imageUrl,
            publicMetadata: user.publicMetadata as Record<string, unknown> | undefined,
          }
        : null,
    [
      user?.id,
      user?.fullName,
      user?.firstName,
      user?.lastName,
      user?.username,
      user?.primaryEmailAddress?.emailAddress,
      user?.imageUrl,
    ]
  );

  const value = useMemo<AppAuthBridgeValue>(
    () => ({
      clerkEnabled: true,
      isLoaded: Boolean(userLoaded && authLoaded),
      isSignedIn: Boolean(userSignedIn),
      userId: userId ?? null,
      user: mappedUser,
      getToken: stableGetToken,
      signOut: stableSignOut,
    }),
    [userLoaded, authLoaded, userSignedIn, userId, mappedUser, stableGetToken, stableSignOut]
  );

  return (
    <AppAuthBridgeContext.Provider value={value}>
      {children}
    </AppAuthBridgeContext.Provider>
  );
}

export function ClerkAuthProvider({ children }: { children: React.ReactNode }) {
  const [resolvedKey, setResolvedKey] = useState<string>(
    isValidClerkPublishableKey(CLERK_PUBLISHABLE_KEY) ? CLERK_PUBLISHABLE_KEY : ''
  );
  const [resolvingRuntimeKey, setResolvingRuntimeKey] = useState<boolean>(
    !isValidClerkPublishableKey(CLERK_PUBLISHABLE_KEY)
  );

  // Runtime fallback: if build-time VITE_CLERK_PUBLISHABLE_KEY wasn't baked in,
  // check /api/public-config so deployments with server-side public config still hydrate Clerk.
  useEffect(() => {
    if (isValidClerkPublishableKey(resolvedKey)) {
      setResolvingRuntimeKey(false);
      return;
    }

    let active = true;
    const apiBase = String((import.meta as any).env?.VITE_API_BASE_URL || '')
      .trim()
      .replace(/\/+$/, '');
    const configUrl = apiBase ? `${apiBase}/api/public-config` : '/api/public-config';

    fetch(configUrl)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const candidate = String(data?.clerkPublishableKey || '').trim();
        if (isValidClerkPublishableKey(candidate)) {
          setResolvedKey(candidate);
        }
      })
      .catch(() => {
        // stay in unconfigured fallback if no backend is reachable
      })
      .finally(() => {
        if (active) setResolvingRuntimeKey(false);
      });

    return () => {
      active = false;
    };
  }, [resolvedKey]);

  if (!isValidClerkPublishableKey(resolvedKey)) {
    return (
      <AppAuthBridgeContext.Provider
        value={{
          clerkEnabled: false,
          isLoaded: !resolvingRuntimeKey,
          isSignedIn: false,
          userId: null,
          user: null,
          getToken: async () => null,
          signOut: async () => {},
        }}
      >
        {children}
      </AppAuthBridgeContext.Provider>
    );
  }

  return (
    <ClerkProvider publishableKey={resolvedKey} afterSignOutUrl="/">
      <LiveClerkBridge>{children}</LiveClerkBridge>
    </ClerkProvider>
  );
}

export function useAppAuth(): AppAuthBridgeValue {
  return useContext(AppAuthBridgeContext);
}

export function useAppUser() {
  const ctx = useContext(AppAuthBridgeContext);
  return {
    isLoaded: ctx.isLoaded,
    isSignedIn: ctx.isSignedIn,
    user: ctx.user,
    clerkEnabled: ctx.clerkEnabled,
  };
}

export function deriveHandleFromClerkUser(user: AppClerkUserShape | null): string {
  if (!user) return '@guest';
  if (user.username && user.username.trim()) {
    return user.username.startsWith('@') ? user.username : `@${user.username}`;
  }
  const email = user.primaryEmailAddress?.emailAddress || '';
  if (email.includes('@')) {
    const prefix = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
    return `@${prefix || 'member'}`;
  }
  const nameSlug = (user.fullName || user.firstName || 'member')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return `@${nameSlug || 'member'}`;
}
