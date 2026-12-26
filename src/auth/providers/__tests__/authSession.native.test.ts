// Spec 001, criteria 6–8 (native session: listener, sign-out, delete user).
import { deleteUser, getAuth, onAuthStateChanged, signOut } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { authSession } from '../authSession.native';

jest.mock('@react-native-firebase/auth', () => {
  const auth = { currentUser: { uid: 'u1' } as unknown };
  return {
    getAuth: jest.fn(() => auth),
    onAuthStateChanged: jest.fn(() => () => {}),
    signOut: jest.fn(async () => {}),
    deleteUser: jest.fn(async () => {}),
  };
});

beforeEach(() => jest.clearAllMocks());

describe('authSession (native)', () => {
  it('maps the Firebase user, including the last sign-in time', () => {
    const cb = jest.fn();
    authSession.onAuthStateChanged(cb);
    const listener = (onAuthStateChanged as jest.Mock).mock.calls[0][1];
    listener({
      uid: 'u1',
      email: 'ana@example.com',
      metadata: { lastSignInTime: '2026-12-26T10:00:00.000Z' },
    });
    expect(cb).toHaveBeenLastCalledWith({
      uid: 'u1',
      email: 'ana@example.com',
      lastSignInAt: Date.parse('2026-12-26T10:00:00.000Z'),
    });
    listener(null);
    expect(cb).toHaveBeenLastCalledWith(null);
  });

  it('signs out of Firebase and, best effort, Google', async () => {
    (GoogleSignin.signOut as jest.Mock).mockRejectedValueOnce(new Error('not signed in'));
    await authSession.signOut();
    expect(signOut).toHaveBeenCalledWith(getAuth());
    expect(GoogleSignin.signOut).toHaveBeenCalled();
  });

  it('deletes the current Firebase user', async () => {
    await authSession.deleteCurrentUser();
    expect(deleteUser).toHaveBeenCalledWith(getAuth().currentUser);
  });
});
