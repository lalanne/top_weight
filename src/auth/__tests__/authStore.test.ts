// Spec 001: criteria 1–8 and 11 at the store level, with fake providers.
import { createAuthStore, RECENT_SIGN_IN_MS } from '../authStore';
import type {
  AccountData,
  AppleAuth,
  AuthSession,
  AuthUser,
  EmailAuth,
  GoogleAuth,
} from '../types';
import { SIGN_IN_CANCELLED } from '../types';

const NOW = 1_800_000_000_000;
const user = (over: Partial<AuthUser> = {}): AuthUser => ({
  uid: 'u1',
  email: 'ana@example.com',
  lastSignInAt: NOW,
  ...over,
});

function setup() {
  let listener: (u: AuthUser | null) => void = () => {};
  const calls: string[] = [];
  const session: jest.Mocked<AuthSession> = {
    onAuthStateChanged: jest.fn((cb) => {
      listener = cb;
      return () => {};
    }),
    signOut: jest.fn(async () => {
      calls.push('signOut');
    }),
    deleteCurrentUser: jest.fn(async () => {
      calls.push('deleteUser');
    }),
  };
  const google: jest.Mocked<GoogleAuth> = { signIn: jest.fn(async () => {}) };
  const apple: jest.Mocked<AppleAuth> = {
    isAvailable: jest.fn(async () => true),
    signIn: jest.fn(async () => {}),
  };
  const email: jest.Mocked<EmailAuth> = {
    register: jest.fn(async () => {}),
    signIn: jest.fn(async () => {}),
    sendPasswordReset: jest.fn(async () => {}),
  };
  const account: jest.Mocked<AccountData> = {
    ensureUserDoc: jest.fn(async () => {}),
    deleteUserData: jest.fn(async () => {
      calls.push('deleteData');
    }),
    deleteUserFiles: jest.fn(async () => {
      calls.push('deleteFiles');
    }),
  };
  const useStore = createAuthStore({ session, google, apple, email, account, now: () => NOW });
  const emit = (u: AuthUser | null) => listener(u);
  return { useStore, session, google, apple, email, account, emit, calls };
}

describe('authStore', () => {
  it('starts initializing and follows the auth listener (criteria 1, 6)', () => {
    const { useStore, emit } = setup();
    expect(useStore.getState().status).toBe('initializing');
    emit(null);
    expect(useStore.getState()).toMatchObject({ status: 'signedOut', user: null });
    emit(user());
    expect(useStore.getState()).toMatchObject({ status: 'signedIn', user: user() });
  });

  it('reports whether Sign in with Apple is available (criterion 10)', async () => {
    const yes = setup();
    await new Promise((r) => setTimeout(r, 0));
    expect(yes.useStore.getState().appleAvailable).toBe(true);
    expect(yes.apple.isAvailable).toHaveBeenCalledTimes(1);
  });

  it('creates users/{uid} when an account signs in (criteria 2, 3, 10)', async () => {
    const { emit, account } = setup();
    emit(user());
    await Promise.resolve();
    expect(account.ensureUserDoc).toHaveBeenCalledWith(user());
  });

  it('stays signed in if creating the user doc fails (it is retried next sign-in)', async () => {
    const { useStore, emit, account } = setup();
    account.ensureUserDoc.mockRejectedValueOnce(new Error('offline'));
    emit(user());
    await new Promise((r) => setTimeout(r, 0));
    expect(useStore.getState().status).toBe('signedIn');
  });

  it.each(['signInWithGoogle', 'signInWithApple'] as const)(
    '%s treats a cancelled sign-in as a silent no-op',
    async (action) => {
      const { useStore, google, apple } = setup();
      (action === 'signInWithGoogle' ? google : apple).signIn.mockRejectedValueOnce({
        code: SIGN_IN_CANCELLED,
      });
      await expect(useStore.getState()[action]()).resolves.toBeUndefined();
    },
  );

  it('maps provider errors to plain-language messages (criterion 4)', async () => {
    const { useStore, email } = setup();
    email.signIn.mockRejectedValueOnce({ code: 'auth/invalid-credential' });
    await expect(useStore.getState().signInWithEmail('a@b.c', 'x')).rejects.toEqual({
      code: 'auth/invalid-credential',
      message: 'Incorrect email or password.',
    });
  });

  it('registers with email and password (criterion 3)', async () => {
    const { useStore, email } = setup();
    await useStore.getState().registerWithEmail('ana@example.com', 'secret1');
    expect(email.register).toHaveBeenCalledWith('ana@example.com', 'secret1');
  });

  it('trims the email before sending it to Firebase', async () => {
    const { useStore, email } = setup();
    await useStore.getState().signInWithEmail('  ana@example.com ', 'secret1');
    expect(email.signIn).toHaveBeenCalledWith('ana@example.com', 'secret1');
  });

  it('never reveals whether an email exists on password reset (criterion 5)', async () => {
    const { useStore, email } = setup();
    email.sendPasswordReset.mockRejectedValueOnce({ code: 'auth/user-not-found' });
    await expect(useStore.getState().sendPasswordReset('nobody@x.y')).resolves.toBeUndefined();
    await useStore.getState().sendPasswordReset('ana@example.com');
    expect(email.sendPasswordReset).toHaveBeenLastCalledWith('ana@example.com');
  });

  it('runs sign-out hooks so other stores clear their data (criterion 7)', async () => {
    const { useStore, session, emit } = setup();
    const reset = jest.fn();
    useStore.getState().onSignOut(reset);
    emit(user());
    await useStore.getState().signOut();
    expect(session.signOut).toHaveBeenCalled();
    emit(null);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(useStore.getState().status).toBe('signedOut');
  });

  it('deletes data, then files, then the Auth user (criterion 8)', async () => {
    const { useStore, emit, calls, account } = setup();
    emit(user({ lastSignInAt: NOW - 60_000 }));
    await useStore.getState().deleteAccount();
    expect(account.deleteUserData).toHaveBeenCalledWith('u1');
    expect(account.deleteUserFiles).toHaveBeenCalledWith('u1');
    expect(calls).toEqual(['deleteData', 'deleteFiles', 'deleteUser']);
  });

  it('deletes nothing and signs out when the sign-in is stale (criterion 11)', async () => {
    const { useStore, emit, calls } = setup();
    emit(user({ lastSignInAt: NOW - RECENT_SIGN_IN_MS - 1 }));
    await expect(useStore.getState().deleteAccount()).rejects.toMatchObject({
      code: 'auth/requires-recent-login',
      message: 'For your security, sign in again, then delete your account.',
    });
    expect(calls).toEqual(['signOut']);
    // The sign-in screen explains why the user is there (criterion 11).
    emit(null);
    expect(useStore.getState().notice).toBe(
      'For your security, sign in again, then delete your account.',
    );
    emit(user());
    expect(useStore.getState().notice).toBeNull();
  });

  it("signs out too if Firebase itself says the sign-in isn't recent enough", async () => {
    const { useStore, emit, session, calls } = setup();
    emit(user());
    session.deleteCurrentUser.mockRejectedValueOnce({ code: 'auth/requires-recent-login' });
    await expect(useStore.getState().deleteAccount()).rejects.toMatchObject({
      code: 'auth/requires-recent-login',
    });
    expect(calls).toEqual(['deleteData', 'deleteFiles', 'signOut']);
  });

  it('refuses to delete when nobody is signed in', async () => {
    const { useStore, calls } = setup();
    await expect(useStore.getState().deleteAccount()).rejects.toBeTruthy();
    expect(calls).toEqual([]);
  });
});
