import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, listAll, ref } from 'firebase/storage';

import { db, storage } from '../../firebase/firebaseApp';
import { createAccountData, type FirestoreFns, type StorageFns } from '../accountDataCore';
import type { AccountData } from '../types';

const notConfigured = async () => {
  throw { code: 'app/not-configured' };
};

export const accountData: AccountData =
  db && storage
    ? createAccountData(
        {
          db,
          doc,
          collection,
          getDoc,
          getDocs,
          setDoc,
          writeBatch,
          serverTimestamp,
        } as unknown as FirestoreFns,
        { storage, ref, listAll, deleteObject } as unknown as StorageFns,
      )
    : {
        ensureUserDoc: notConfigured,
        deleteUserData: notConfigured,
        deleteUserFiles: notConfigured,
      };
