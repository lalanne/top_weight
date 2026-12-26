// The web Firebase app must not crash the bundle at import time when no
// EXPO_PUBLIC_FIREBASE_* config is set (fresh clone, CI web export), and
// must pass the env config through unchanged when it is.
const mockInitializeApp = jest.fn((config: object) => ({ options: config }));
const mockGetAuth = jest.fn(() => ({ kind: 'auth' }));

jest.mock('firebase/app', () => ({
  getApps: () => [],
  getApp: jest.fn(),
  initializeApp: mockInitializeApp,
}));
jest.mock('firebase/auth', () => ({ getAuth: mockGetAuth }));
const mockInitializeFirestore = jest.fn((_app: unknown, _settings: unknown) => ({ kind: 'db' }));
jest.mock('firebase/firestore', () => ({
  initializeFirestore: (app: unknown, settings: unknown) => mockInitializeFirestore(app, settings),
  persistentLocalCache: (opts: object) => ({ kind: 'persistent', ...opts }),
  persistentMultipleTabManager: () => ({ kind: 'multi-tab' }),
}));
jest.mock('firebase/storage', () => ({ getStorage: jest.fn(() => ({ kind: 'storage' })) }));

describe('firebaseApp (web SDK)', () => {
  const saved = { ...process.env };

  afterEach(() => {
    process.env = { ...saved };
    jest.clearAllMocks();
  });

  it('exports null app and auth, without initializing, when config is missing', () => {
    delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
    jest.isolateModules(() => {
      const mod = require('../firebaseApp');
      expect(mod.app).toBeNull();
      expect(mod.auth).toBeNull();
      expect(mod.db).toBeNull();
      expect(mod.storage).toBeNull();
    });
    expect(mockInitializeApp).not.toHaveBeenCalled();
  });

  it('initializes with exactly the EXPO_PUBLIC_* config when set', () => {
    Object.assign(process.env, {
      EXPO_PUBLIC_FIREBASE_API_KEY: 'key',
      EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'demo.firebaseapp.com',
      EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'demo-top-weight',
      EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'demo.appspot.com',
      EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '123',
      EXPO_PUBLIC_FIREBASE_APP_ID: '1:123:web:abc',
    });
    jest.isolateModules(() => {
      const mod = require('../firebaseApp');
      expect(mod.app).not.toBeNull();
      expect(mod.auth).toEqual({ kind: 'auth' });
      // Spec 001: account deletion needs Firestore and Storage on web too.
      expect(mod.db).toEqual({ kind: 'db' });
      // Spec 000 / 004: works offline once loaded — IndexedDB cache, shared across tabs.
      expect(mockInitializeFirestore).toHaveBeenCalledWith(mod.app, {
        localCache: { kind: 'persistent', tabManager: { kind: 'multi-tab' } },
      });
      expect(mod.storage).toEqual({ kind: 'storage' });
    });
    expect(mockInitializeApp).toHaveBeenCalledWith({
      apiKey: 'key',
      authDomain: 'demo.firebaseapp.com',
      projectId: 'demo-top-weight',
      storageBucket: 'demo.appspot.com',
      messagingSenderId: '123',
      appId: '1:123:web:abc',
    });
  });
});
