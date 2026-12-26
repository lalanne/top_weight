// Spec 001, criterion 10 (native): nonce handling and exact call shapes.
import { AppleAuthProvider, getAuth, signInWithCredential } from '@react-native-firebase/auth';
import * as Apple from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

import { SIGN_IN_CANCELLED } from '../../types';
import { appleAuth } from '../appleAuthProvider.native';

jest.mock('expo-apple-authentication', () => ({
  isAvailableAsync: jest.fn(),
  signInAsync: jest.fn(),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'raw-nonce'),
  digestStringAsync: jest.fn(async () => 'hashed-nonce'),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ name: 'auth' })),
  signInWithCredential: jest.fn(async () => ({ user: { uid: 'u1' } })),
  AppleAuthProvider: { credential: jest.fn((token, nonce) => ({ token, nonce })) },
}));

const setOS = (os: string) =>
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
const original = Platform.OS;
afterEach(() => {
  setOS(original);
  jest.clearAllMocks();
});

describe('appleAuth (native)', () => {
  it('is available only on iOS devices that support it', async () => {
    setOS('ios');
    (Apple.isAvailableAsync as jest.Mock).mockResolvedValueOnce(true);
    await expect(appleAuth.isAvailable()).resolves.toBe(true);
    setOS('android');
    await expect(appleAuth.isAvailable()).resolves.toBe(false);
    expect(Apple.isAvailableAsync).toHaveBeenCalledTimes(1);
  });

  it('sends Apple the hashed nonce and Firebase the raw one', async () => {
    (Apple.signInAsync as jest.Mock).mockResolvedValueOnce({ identityToken: 'apple-token' });

    await appleAuth.signIn();

    expect(Crypto.digestStringAsync).toHaveBeenCalledWith('SHA-256', 'raw-nonce');
    expect(Apple.signInAsync).toHaveBeenCalledWith({
      requestedScopes: [0, 1],
      nonce: 'hashed-nonce',
    });
    expect(AppleAuthProvider.credential).toHaveBeenCalledWith('apple-token', 'raw-nonce');
    expect(signInWithCredential).toHaveBeenCalledWith(getAuth(), {
      token: 'apple-token',
      nonce: 'raw-nonce',
    });
  });

  it('reports the user backing out as cancelled', async () => {
    (Apple.signInAsync as jest.Mock).mockRejectedValueOnce({ code: 'ERR_REQUEST_CANCELED' });
    await expect(appleAuth.signIn()).rejects.toEqual({ code: SIGN_IN_CANCELLED });
  });

  it('fails when Apple returns no identity token', async () => {
    (Apple.signInAsync as jest.Mock).mockResolvedValueOnce({ identityToken: null });
    await expect(appleAuth.signIn()).rejects.toEqual({ code: 'unknown' });
    expect(signInWithCredential).not.toHaveBeenCalled();
  });
});
