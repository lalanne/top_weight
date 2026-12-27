// The repositories get the real SDK functions on each platform.
import * as nativeSdk from '@react-native-firebase/firestore';
import * as webSdk from 'firebase/firestore';

import { firestoreFns as nativeFns } from '../firestore.native';
import { firestoreFns as webFns } from '../firestore.web';

jest.mock('firebase/firestore', () => {
  const names = [
    'doc',
    'collection',
    'query',
    'where',
    'getDoc',
    'getDocs',
    'setDoc',
    'updateDoc',
    'writeBatch',
    'serverTimestamp',
    'onSnapshot',
  ];
  return Object.fromEntries(names.map((n) => [n, jest.fn()]));
});
jest.mock('../../firebase/firebaseApp', () => ({ db: { kind: 'web-db' } }));

const NAMES = [
  'doc',
  'collection',
  'query',
  'where',
  'getDoc',
  'getDocs',
  'setDoc',
  'updateDoc',
  'writeBatch',
  'serverTimestamp',
  'onSnapshot',
] as const;

describe('firestoreFns', () => {
  it.each(NAMES)('native passes through %s', (name) => {
    expect(nativeFns[name]).toBe((nativeSdk as Record<string, unknown>)[name]);
  });

  it.each(NAMES)('web passes through %s', (name) => {
    expect(webFns[name]).toBe((webSdk as Record<string, unknown>)[name]);
  });

  it('uses each platform’s database', () => {
    expect(nativeFns.db).toBe((nativeSdk.getFirestore as jest.Mock).mock.results.at(-1)?.value);
    expect(webFns.db).toEqual({ kind: 'web-db' });
  });
});
