// Spec 009: TestFlight build 5 crashed at launch with "Symbol not found ...
// ExpoModulesCore ... referenced from ExpoFont". @expo/vector-icons' peer
// dependency (expo-font >=14) let npm install SDK 58's expo-font at the top
// of node_modules, where autolinking found it, next to SDK 57's core. Every
// native package the installed Expo SDK ships with must come from that SDK.
import { readFileSync } from 'fs';
import { join } from 'path';

const semver = require('semver');
const root = join(__dirname, '..', '..', '..');
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const expoVersion: string = lock.packages['node_modules/expo'].version;
const bundled: Record<string, string> = require('expo/bundledNativeModules.json');

// Linked from the top of node_modules: what autolinking compiles in.
const installed = Object.entries(bundled)
  .map(([name, range]) => ({ name, range, entry: lock.packages[`node_modules/${name}`] }))
  .filter((p) => p.entry && !p.name.startsWith('@types/') && p.name !== 'jest-expo');

describe('native module versions (spec 009)', () => {
  it('finds the Expo SDK packages in the lockfile', () => {
    expect(installed.map((p) => p.name)).toEqual(
      expect.arrayContaining(['expo-font', 'expo-modules-core', 'expo-constants']),
    );
  });

  it.each(installed)('$name is from the same Expo SDK as expo', ({ name, range, entry }) => {
    const sdkMajor = semver.major(expoVersion);
    const wanted = semver.minVersion(range);
    // Packages versioned with the SDK (57.x) must match its major; others
    // (react-native-svg 15.x, ...) must at least share the expected major.
    expect({ name, major: semver.major(entry.version) }).toEqual({
      name,
      major: semver.major(wanted) === sdkMajor ? sdkMajor : semver.major(wanted),
    });
  });
});
