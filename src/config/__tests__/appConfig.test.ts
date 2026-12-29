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

  // Spec 009.
  it('uploads as a newer build of the Swift app’s App Store record', () => {
    expect(Number(expo.ios.buildNumber)).toBeGreaterThan(2);
    expect(expo.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('is linked to its EAS project, and OTA updates come from that project', () => {
    const projectId = expo.extra?.eas?.projectId;
    expect(projectId).toMatch(/^[0-9a-f-]{36}$/);
    expect(expo.updates?.url).toBe(`https://u.expo.dev/${projectId}`);
  });

  it('belongs to the same Expo account as cheap', () => {
    expect(expo.owner).toBe('orcla');
  });

  it('declares no non-exempt encryption', () => {
    expect(expo.ios.config.usesNonExemptEncryption).toBe(false);
  });

  it('ties OTA updates to the app version, so JS updates only reach matching binaries', () => {
    expect(expo.runtimeVersion).toEqual({ policy: 'appVersion' });
  });

  it('takes the Firebase native config files from EAS file env vars when set', () => {
    jest.isolateModules(() => {
      process.env.GOOGLE_SERVICE_INFO_PLIST = '/eas/GoogleService-Info.plist';
      process.env.GOOGLE_SERVICES_JSON = '/eas/google-services.json';
      try {
        const fresh = require('../../../app.config.js');
        expect(fresh.expo.ios.googleServicesFile).toBe('/eas/GoogleService-Info.plist');
        expect(fresh.expo.android.googleServicesFile).toBe('/eas/google-services.json');
      } finally {
        delete process.env.GOOGLE_SERVICE_INFO_PLIST;
        delete process.env.GOOGLE_SERVICES_JSON;
      }
    });
  });
});

describe('eas.json (spec 009)', () => {
  const eas = require('../../../eas.json');

  it('has development, preview and production profiles on their own channels', () => {
    expect(eas.build.development).toMatchObject({
      developmentClient: true,
      channel: 'development',
    });
    expect(eas.build.preview).toMatchObject({ channel: 'preview', ios: { distribution: 'store' } });
    expect(eas.build.production).toMatchObject({ channel: 'production' });
  });

  it('reads each profile’s file variables (Firebase plist) from a named EAS environment', () => {
    expect(eas.build.development.environment).toBe('development');
    expect(eas.build.preview.environment).toBe('preview');
    expect(eas.build.production.environment).toBe('production');
  });

  it('increments the build number on EAS, never below the app config', () => {
    expect(eas.cli.appVersionSource).toBe('remote');
    expect(eas.build.preview.autoIncrement).toBe(true);
    expect(eas.build.production.autoIncrement).toBe(true);
  });

  it('submits to Apple team XS3AAHNCSL', () => {
    for (const profile of ['preview', 'production']) {
      expect(eas.submit[profile].ios).toMatchObject({
        appleTeamId: 'XS3AAHNCSL',
        // The existing Top Weight App Store Connect app (first upload, 2026-12-29).
        ascAppId: '6791816138',
      });
    }
  });
});
