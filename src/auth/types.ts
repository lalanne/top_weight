// Spec 001. The auth layer is split by concern so each piece has one
// native (@react-native-firebase / Expo) and one web (firebase JS SDK)
// implementation behind the same interface.

export type AuthUser = {
  uid: string;
  email: string | null;
  /** Epoch ms of the last sign-in, used by account deletion's recency check. */
  lastSignInAt: number | null;
};

/** What every SDK error looks like to us: a Firebase-style code. */
export type AuthErrorLike = { code?: string; message?: string };

/** Our own code for a sign-in the user backed out of (never shown). */
export const SIGN_IN_CANCELLED = 'auth/sign-in-cancelled';

/** The one Firebase Auth instance: listener, sign-out, deleting the user. */
export interface AuthSession {
  onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void;
  signOut(): Promise<void>;
  deleteCurrentUser(): Promise<void>;
}

export interface GoogleAuth {
  signIn(): Promise<void>;
}

export interface AppleAuth {
  /** iOS: device support; web: always; Android: never (spec 001). */
  isAvailable(): Promise<boolean>;
  signIn(): Promise<void>;
}

export interface EmailAuth {
  register(email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
}

/** Firestore + Storage side of the account: users/{uid} and its files. */
export interface AccountData {
  ensureUserDoc(user: AuthUser): Promise<void>;
  deleteUserData(uid: string): Promise<void>;
  deleteUserFiles(uid: string): Promise<void>;
}
