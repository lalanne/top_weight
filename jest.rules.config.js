module.exports = {
  testEnvironment: 'node',
  // One emulator, one Firestore namespace (demo-top-weight), and each file calls
  // clearFirestore() in afterEach — so the files must not run in parallel.
  maxWorkers: 1,
  roots: ['<rootDir>/firebase/tests'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/firebase/tests/tsconfig.json' }],
    // firebase-admin's Auth (spec 008's migration) depends on jose, which
    // ships only ES modules; compile it to CommonJS for Jest.
    '^.+\\.js$': ['babel-jest', { plugins: ['@babel/plugin-transform-modules-commonjs'] }],
  },
  transformIgnorePatterns: ['/node_modules/(?!jose/)'],
};
