import {
  deleteObject,
  getDownloadURL,
  getStorage,
  putFile,
  ref,
} from '@react-native-firebase/storage';

import { ignoreNotFound, PHOTO_METADATA, type PhotoStorage } from './photoStorageTypes';

export const photoStorage: PhotoStorage = {
  async upload(path, localUri) {
    await putFile(ref(getStorage(), path), localUri, PHOTO_METADATA);
  },
  downloadUrl: (path) => getDownloadURL(ref(getStorage(), path)),
  async remove(path) {
    await deleteObject(ref(getStorage(), path)).catch(ignoreNotFound);
  },
};
