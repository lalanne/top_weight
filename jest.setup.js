// Every screen renders through the Screen primitive (spec 003), which
// calls useSafeAreaInsets() — needs a mocked SafeAreaProvider context in
// every component test, not just Screen's own. The library ships its own
// official mock for exactly this.
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

// AsyncStorage's native module isn't available under Jest; the library
// ships an in-memory mock (spec 004: last used profile/exercise).
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Swipe rows (spec 005) use react-native-gesture-handler's native module.
require('react-native-gesture-handler/jestSetup');
