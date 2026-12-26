import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
} from '@react-native-firebase/firestore';
import { deleteObject, getStorage, listAll, ref } from '@react-native-firebase/storage';

import { createAccountData, type FirestoreFns, type StorageFns } from '../accountDataCore';
import type { AccountData } from '../types';

// Resolved lazily so importing this module never touches the native SDK.
export const accountData: AccountData = {
  ensureUserDoc: (user) => build().ensureUserDoc(user),
  deleteUserData: (uid) => build().deleteUserData(uid),
  deleteUserFiles: (uid) => build().deleteUserFiles(uid),
};

function build() {
  return createAccountData(
    {
      db: getFirestore(),
      doc,
      collection,
      getDoc,
      getDocs,
      setDoc,
      writeBatch,
      serverTimestamp,
    } as unknown as FirestoreFns,
    { storage: getStorage(), ref, listAll, deleteObject } as unknown as StorageFns,
  );
}
