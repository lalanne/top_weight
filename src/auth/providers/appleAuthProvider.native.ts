import { AppleAuthProvider, getAuth, signInWithCredential } from '@react-native-firebase/auth';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

import type { AppleAuth } from '../types';
import { SIGN_IN_CANCELLED } from '../types';

// Sign in with Apple on iOS (spec 001, criterion 10). Firebase checks that
// the SHA-256 of the raw nonce it receives matches the nonce in Apple's
// identity token, so Apple gets the hash and Firebase the raw value.
export const appleAuth: AppleAuth = {
  async isAvailable() {
    if (Platform.OS !== 'ios') return false;
    return AppleAuthentication.isAvailableAsync();
  },

  async signIn() {
    const rawNonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      rawNonce,
    );
    let identityToken: string | null;
    try {
      ({ identityToken } = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      }));
    } catch (error) {
      if ((error as { code?: string })?.code === 'ERR_REQUEST_CANCELED') {
        throw { code: SIGN_IN_CANCELLED };
      }
      throw error;
    }
    if (!identityToken) throw { code: 'unknown' };
    await signInWithCredential(getAuth(), AppleAuthProvider.credential(identityToken, rawNonce));
  },
};
