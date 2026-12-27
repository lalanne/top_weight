import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { storage } from '../firebase/firebaseApp';
import { ignoreNotFound, PHOTO_METADATA, type PhotoStorage } from './photoStorageTypes';

function storageRef(path: string) {
  if (!storage) throw { code: 'app/not-configured' };
  return ref(storage, path);
}

export const photoStorage: PhotoStorage = {
  async upload(path, localUri) {
    // On web the picker and manipulator hand back a blob: or data: URI.
    const blob = await (await fetch(localUri)).blob();
    await uploadBytes(storageRef(path), blob, PHOTO_METADATA);
  },
  downloadUrl: (path) => getDownloadURL(storageRef(path)),
  async remove(path) {
    await deleteObject(storageRef(path)).catch(ignoreNotFound);
  },
};
