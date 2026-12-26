import { getAuth, GoogleAuthProvider, signInWithCredential } from '@react-native-firebase/auth';
import {
  GoogleSignin,
  isCancelledResponse,
  isSuccessResponse,
} from '@react-native-google-signin/google-signin';

import type { GoogleAuth } from '../types';
import { SIGN_IN_CANCELLED } from '../types';

// The Web OAuth client ID Firebase creates when Google sign-in is enabled.
// Google Sign-In needs it, even on iOS, to issue an ID token Firebase
// accepts. It's not the iOS client ID in GoogleService-Info.plist.
function webClientId(): string {
  const id = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!id) throw { code: 'app/not-configured' };
  return id;
}

export const googleAuth: GoogleAuth = {
  async signIn() {
    GoogleSignin.configure({ webClientId: webClientId() });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) throw { code: SIGN_IN_CANCELLED };
    if (!isSuccessResponse(response) || !response.data.idToken) throw { code: 'unknown' };
    const credential = GoogleAuthProvider.credential(response.data.idToken);
    await signInWithCredential(getAuth(), credential);
  },
};
