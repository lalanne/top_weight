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

  it('explains photo and camera access for profile photos (spec 003)', () => {
    const picker = expo.plugins.find(
      (p: string | [string, unknown]) => Array.isArray(p) && p[0] === 'expo-image-picker',
    );
    expect(picker[1]).toEqual({
      photosPermission: 'Top Weight uses your photos to set a profile picture.',
      cameraPermission: 'Top Weight uses the camera to take a profile picture.',
    });
  });
});
