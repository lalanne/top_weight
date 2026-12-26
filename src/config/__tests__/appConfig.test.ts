// Spec 001 criterion 10 and spec 009: the native config the providers need.
const config = require('../../../app.config.js');

describe('app config', () => {
  const { expo } = config;

  it('keeps the existing App Store bundle id', () => {
    expect(expo.ios.bundleIdentifier).toBe('com.topweight.app');
  });

  it('enables Sign in with Apple on iOS (entitlement + config plugin)', () => {
    expect(expo.ios.usesAppleSignIn).toBe(true);
    expect(expo.plugins).toContain('expo-apple-authentication');
  });

  it('registers the native Firebase and Google Sign-In plugins', () => {
    const names = expo.plugins.map((p: string | [string, unknown]) =>
      Array.isArray(p) ? p[0] : p,
    );
    expect(names).toEqual(
      expect.arrayContaining([
        '@react-native-firebase/app',
        '@react-native-firebase/auth',
        '@react-native-google-signin/google-signin',
      ]),
    );
  });
});
