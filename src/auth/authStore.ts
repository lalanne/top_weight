import { create } from 'zustand';

import { mapAuthError, RECENT_LOGIN_MESSAGE } from './mapAuthError';
import type {
  AccountData,
  AppleAuth,
  AuthErrorLike,
  AuthSession,
  AuthUser,
  EmailAuth,
  GoogleAuth,
} from './types';
import { SIGN_IN_CANCELLED } from './types';

/** How fresh a sign-in must be before account deletion starts (criterion 11).
 * Firebase's own window for deleteUser is about 5 minutes. */
export const RECENT_SIGN_IN_MS = 5 * 60 * 1000;

type AuthStatus = 'initializing' | 'signedOut' | 'signedIn';

export type AuthStore = {
  user: AuthUser | null;
  status: AuthStatus;
  appleAvailable: boolean;
  /** One-off message for the sign-in screen (e.g. why the user was signed out). */
  notice: string | null;

  signInWithGoogle(): Promise<void>;
  signInWithApple(): Promise<void>;
  signInWithEmail(email: string, password: string): Promise<void>;
  registerWithEmail(email: string, password: string): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  /** Other stores register their reset here so signing out clears them (criterion 7). */
  onSignOut(reset: () => void): () => void;
};

export type AuthProviders = {
  session: AuthSession;
  google: GoogleAuth;
  apple: AppleAuth;
  email: EmailAuth;
  account: AccountData;
  now?: () => number;
};

const recentLoginError = () => ({
  code: 'auth/requires-recent-login',
  message: RECENT_LOGIN_MESSAGE,
});

export function createAuthStore(providers: AuthProviders) {
  const { session, google, apple, email, account } = providers;
  const now = providers.now ?? Date.now;
  const signOutHooks = new Set<() => void>();

  async function social(signIn: () => Promise<void>) {
    try {
      await signIn();
    } catch (error) {
      // Backing out of the Google/Apple sheet isn't an error to show.
      if ((error as AuthErrorLike)?.code === SIGN_IN_CANCELLED) return;
      throw mapAuthError(error as AuthErrorLike);
    }
  }

  async function mapped(action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      throw mapAuthError(error as AuthErrorLike);
    }
  }

  const useAuthStore = create<AuthStore>()((set, get) => {
    async function signOutForRecentLogin(): Promise<never> {
      set({ notice: RECENT_LOGIN_MESSAGE });
      await session.signOut();
      throw recentLoginError();
    }

    return {
      user: null,
      status: 'initializing',
      appleAvailable: false,
      notice: null,

      signInWithGoogle: () => social(() => google.signIn()),
      signInWithApple: () => social(() => apple.signIn()),
      signInWithEmail: (e, password) => mapped(() => email.signIn(e.trim(), password)),
      registerWithEmail: (e, password) => mapped(() => email.register(e.trim(), password)),

      sendPasswordReset: async (e) => {
        try {
          await email.sendPasswordReset(e.trim());
        } catch (error) {
          // Never reveal whether an account exists (criterion 5).
          if ((error as AuthErrorLike)?.code === 'auth/user-not-found') return;
          throw mapAuthError(error as AuthErrorLike);
        }
      },

      signOut: () => session.signOut(),

      deleteAccount: async () => {
        const user = get().user;
        if (!user) throw mapAuthError({ code: 'auth/no-current-user' });
        // Check before deleting anything: otherwise the data could go and
        // deleteUser then fail, leaving a half-deleted account (criterion 11).
        if (user.lastSignInAt === null || now() - user.lastSignInAt > RECENT_SIGN_IN_MS) {
          await signOutForRecentLogin();
        }
        try {
          await account.deleteUserData(user.uid);
          await account.deleteUserFiles(user.uid);
          await session.deleteCurrentUser();
        } catch (error) {
          if ((error as AuthErrorLike)?.code === 'auth/requires-recent-login') {
            await signOutForRecentLogin();
          }
          throw mapAuthError(error as AuthErrorLike);
        }
      },

      onSignOut: (reset) => {
        signOutHooks.add(reset);
        return () => signOutHooks.delete(reset);
      },
    };
  });

  apple.isAvailable().then(
    (appleAvailable) => useAuthStore.setState({ appleAvailable }),
    () => {},
  );

  // Registered after the store exists so a provider that fires
  // synchronously can't race the initializer.
  session.onAuthStateChanged((user) => {
    const wasSignedIn = useAuthStore.getState().status === 'signedIn';
    if (user) {
      useAuthStore.setState({ user, status: 'signedIn', notice: null });
      // First sign-in creates users/{uid} (criteria 2, 3, 10). A failure
      // (e.g. offline) is retried on the next sign-in; it doesn't sign out.
      account.ensureUserDoc(user).catch(() => {});
    } else {
      useAuthStore.setState({ user: null, status: 'signedOut' });
      if (wasSignedIn) signOutHooks.forEach((reset) => reset());
    }
  });

  return useAuthStore;
}
