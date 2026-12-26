import { GoogleAuthProvider, signInWithRedirect } from 'firebase/auth';

import { auth } from '../../firebase/firebaseApp';
import type { GoogleAuth } from '../types';

// Redirect, not popup (spec 010): in Safari a popup sign-in succeeds but
// Firestore then rejects every request, because the popup's storage is
// partitioned (found in cheap). The sign-in completes when the page comes
// back and the auth listener fires.
export const googleAuth: GoogleAuth = {
  async signIn() {
    if (!auth) throw { code: 'app/not-configured' };
    await signInWithRedirect(auth, new GoogleAuthProvider());
  },
};
