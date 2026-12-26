import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from '@react-native-firebase/firestore';

import type { FirestoreFns } from './firestoreFns';

// Native Firestore keeps an offline cache by default.
export const firestoreFns = {
  get db() {
    return getFirestore();
  },
  doc,
  collection,
  query,
  where,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
  onSnapshot,
} as unknown as FirestoreFns;
