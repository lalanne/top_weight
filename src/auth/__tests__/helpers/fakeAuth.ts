// Test helper: a real authStore over fake providers, for screen tests.
import { createAuthStore } from '../../authStore';
import type { AuthUser } from '../../types';

export function makeFakeAuth(opts: { appleAvailable?: boolean } = {}) {
  let listener: (u: AuthUser | null) => void = () => {};
  const providers = {
    session: {
      onAuthStateChanged: jest.fn((cb: (u: AuthUser | null) => void) => {
        listener = cb;
        return () => {};
      }),
      signOut: jest.fn(async () => listener(null)),
      deleteCurrentUser: jest.fn(async () => listener(null)),
    },
    google: { signIn: jest.fn(async () => {}) },
    apple: {
      isAvailable: jest.fn(async () => opts.appleAvailable ?? true),
      signIn: jest.fn(async () => {}),
    },
    email: {
      register: jest.fn(async () => {}),
      signIn: jest.fn(async () => {}),
      sendPasswordReset: jest.fn(async () => {}),
    },
    account: {
      ensureUserDoc: jest.fn(async () => {}),
      deleteUserData: jest.fn(async () => {}),
      deleteUserFiles: jest.fn(async () => {}),
    },
  };
  const useAuthStore = createAuthStore({ ...providers, now: () => 1_800_000_000_000 });
  const emit = (u: AuthUser | null) => listener(u);
  return { useAuthStore, providers, emit };
}
