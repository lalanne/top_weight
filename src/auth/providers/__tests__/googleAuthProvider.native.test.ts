// Spec 001, criterion 2 (native): exact SDK call shapes.
import { getAuth, GoogleAuthProvider, signInWithCredential } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { SIGN_IN_CANCELLED } from '../../types';
import { googleAuth } from '../googleAuthProvider.native';

const saved = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
beforeEach(() => {
  jest.clearAllMocks();
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'web-client-id';
});
afterAll(() => {
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = saved;
});

describe('googleAuth (native)', () => {
  it('exchanges the Google ID token for a Firebase credential', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({
      type: 'success',
      data: { idToken: 'id-token' },
    });
    (signInWithCredential as jest.Mock).mockResolvedValueOnce({ user: { uid: 'u1' } });

    await googleAuth.signIn();

    expect(GoogleSignin.configure).toHaveBeenCalledWith({ webClientId: 'web-client-id' });
    expect(GoogleSignin.hasPlayServices).toHaveBeenCalledWith({
      showPlayServicesUpdateDialog: true,
    });
    expect(GoogleAuthProvider.credential).toHaveBeenCalledWith('id-token');
    expect(signInWithCredential).toHaveBeenCalledWith(getAuth(), { idToken: 'id-token' });
  });

  it('reports a dismissed picker as cancelled', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({ type: 'cancelled', data: null });
    await expect(googleAuth.signIn()).rejects.toEqual({ code: SIGN_IN_CANCELLED });
    expect(signInWithCredential).not.toHaveBeenCalled();
  });

  it('fails as not configured without a web client ID', async () => {
    delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    await expect(googleAuth.signIn()).rejects.toEqual({ code: 'app/not-configured' });
    expect(GoogleSignin.signIn).not.toHaveBeenCalled();
  });

  it('fails when Google returns no ID token', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({
      type: 'success',
      data: { idToken: null },
    });
    await expect(googleAuth.signIn()).rejects.toEqual({ code: 'unknown' });
  });
});
