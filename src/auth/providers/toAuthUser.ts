import type { AuthUser } from '../types';

// The fields we read exist with the same names on the web SDK's User and
// @react-native-firebase's FirebaseAuthTypes.User.
type FirebaseUserLike = {
  uid: string;
  email: string | null;
  metadata: { lastSignInTime?: string | null };
};

export function toAuthUser(user: FirebaseUserLike): AuthUser {
  const parsed = user.metadata.lastSignInTime ? Date.parse(user.metadata.lastSignInTime) : NaN;
  return {
    uid: user.uid,
    email: user.email,
    lastSignInAt: Number.isNaN(parsed) ? null : parsed,
  };
}
