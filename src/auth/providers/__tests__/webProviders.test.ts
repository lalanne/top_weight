// Spec 001 criteria 2, 3, 5–8, 10 on web, and spec 010's redirect flow:
// exact firebase/auth call shapes for every web provider.
import {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';

import { appleAuth } from '../appleAuthProvider.web';
import { authSession } from '../authSession.web';
import { emailAuth } from '../emailAuthProvider.web';
import { googleAuth } from '../googleAuthProvider.web';

const mockAuth: { auth: { currentUser: unknown } | null } = {
  auth: { currentUser: { uid: 'u1' } },
};
jest.mock('../../../firebase/firebaseApp', () => ({
  get auth() {
    return mockAuth.auth;
  },
}));

jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: jest.fn(function (this: object) {
    Object.assign(this, { providerId: 'google.com' });
  }),
  OAuthProvider: jest.fn(function (this: { scopes: string[] }, id: string) {
    Object.assign(this, { providerId: id, scopes: [] });
    (this as unknown as { addScope: (s: string) => void }).addScope = (s) => this.scopes.push(s);
  }),
  signInWithRedirect: jest.fn(async () => {}),
  createUserWithEmailAndPassword: jest.fn(async () => ({ user: {} })),
  signInWithEmailAndPassword: jest.fn(async () => ({ user: {} })),
  sendPasswordResetEmail: jest.fn(async () => {}),
  onAuthStateChanged: jest.fn(() => () => {}),
  signOut: jest.fn(async () => {}),
  deleteUser: jest.fn(async () => {}),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockAuth.auth = { currentUser: { uid: 'u1' } };
});

describe('googleAuth (web)', () => {
  it('uses the redirect flow, not a popup (spec 010)', async () => {
    await googleAuth.signIn();
    expect(GoogleAuthProvider).toHaveBeenCalledTimes(1);
    expect(signInWithRedirect).toHaveBeenCalledWith(mockAuth.auth, { providerId: 'google.com' });
  });

  it('fails as not configured without a Firebase web config', async () => {
    mockAuth.auth = null;
    await expect(googleAuth.signIn()).rejects.toEqual({ code: 'app/not-configured' });
  });
});

describe('appleAuth (web)', () => {
  it('is available whenever Firebase is configured', async () => {
    await expect(appleAuth.isAvailable()).resolves.toBe(true);
    mockAuth.auth = null;
    await expect(appleAuth.isAvailable()).resolves.toBe(false);
  });

  it('redirects to apple.com asking for email and name', async () => {
    await appleAuth.signIn();
    expect(OAuthProvider).toHaveBeenCalledWith('apple.com');
    const provider = (signInWithRedirect as jest.Mock).mock.calls[0][1];
    expect(provider).toMatchObject({ providerId: 'apple.com', scopes: ['email', 'name'] });
    expect((signInWithRedirect as jest.Mock).mock.calls[0][0]).toBe(mockAuth.auth);
  });
});

describe('emailAuth (web)', () => {
  it('registers, signs in and resets with exactly these arguments', async () => {
    await emailAuth.register('ana@example.com', 'secret1');
    await emailAuth.signIn('ana@example.com', 'secret1');
    await emailAuth.sendPasswordReset('ana@example.com');
    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
      mockAuth.auth,
      'ana@example.com',
      'secret1',
    );
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      mockAuth.auth,
      'ana@example.com',
      'secret1',
    );
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(mockAuth.auth, 'ana@example.com');
  });

  it('fails as not configured without a Firebase web config', async () => {
    mockAuth.auth = null;
    await expect(emailAuth.signIn('a@b.c', 'x')).rejects.toEqual({ code: 'app/not-configured' });
  });
});

describe('authSession (web)', () => {
  it('maps the Firebase user, including the last sign-in time', () => {
    const cb = jest.fn();
    authSession.onAuthStateChanged(cb);
    const listener = (onAuthStateChanged as jest.Mock).mock.calls[0][1];
    listener({ uid: 'u1', email: null, metadata: { lastSignInTime: undefined } });
    expect(cb).toHaveBeenLastCalledWith({ uid: 'u1', email: null, lastSignInAt: null });
  });

  it('reports signed out at once when Firebase is not configured', () => {
    mockAuth.auth = null;
    const cb = jest.fn();
    authSession.onAuthStateChanged(cb);
    expect(cb).toHaveBeenCalledWith(null);
    expect(onAuthStateChanged).not.toHaveBeenCalled();
  });

  it('signs out and deletes the current user', async () => {
    await authSession.signOut();
    await authSession.deleteCurrentUser();
    expect(signOut).toHaveBeenCalledWith(mockAuth.auth);
    expect(deleteUser).toHaveBeenCalledWith({ uid: 'u1' });
  });
});
