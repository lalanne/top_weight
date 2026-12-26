import { createAuthStore } from './authStore';
import { accountData } from './providers/accountData';
import { appleAuth } from './providers/appleAuthProvider';
import { authSession } from './providers/authSession';
import { emailAuth } from './providers/emailAuthProvider';
import { googleAuth } from './providers/googleAuthProvider';

// The `.native` / `.web` file of each provider is picked by the bundler.
export const useAuthStore = createAuthStore({
  session: authSession,
  google: googleAuth,
  apple: appleAuth,
  email: emailAuth,
  account: accountData,
});
