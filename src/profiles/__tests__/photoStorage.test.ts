// Spec 003, criterion 3: exact Storage call shapes on native and web.
import {
  deleteObject as nativeDelete,
  getDownloadURL as nativeUrl,
  putFile,
  ref as nativeRef,
} from '@react-native-firebase/storage';
import {
  deleteObject as webDelete,
  getDownloadURL as webUrl,
  ref as webRef,
  uploadBytes,
} from 'firebase/storage';

import { photoStorage as native } from '../photoStorage.native';
import { photoStorage as web } from '../photoStorage.web';

jest.mock('@react-native-firebase/storage', () => ({
  getStorage: jest.fn(() => ({ name: 'native-storage' })),
  ref: jest.fn((_s, path) => ({ path })),
  putFile: jest.fn(() => Promise.resolve({ state: 'success' })),
  getDownloadURL: jest.fn(async () => 'https://native/url'),
  deleteObject: jest.fn(async () => {}),
}));
jest.mock('firebase/storage', () => ({
  ref: jest.fn((_s, path) => ({ path })),
  uploadBytes: jest.fn(async () => ({})),
  getDownloadURL: jest.fn(async () => 'https://web/url'),
  deleteObject: jest.fn(async () => {}),
}));
jest.mock('../../firebase/firebaseApp', () => ({ storage: { name: 'web-storage' } }));

const PATH = 'users/u1/profiles/p1.jpg';

beforeEach(() => jest.clearAllMocks());

describe('photoStorage (native)', () => {
  it('uploads the local file as image/jpeg to the profile path', async () => {
    await native.upload(PATH, 'file:///out.jpg');
    expect(nativeRef).toHaveBeenCalledWith({ name: 'native-storage' }, PATH);
    expect(putFile).toHaveBeenCalledWith({ path: PATH }, 'file:///out.jpg', {
      contentType: 'image/jpeg',
    });
  });

  it('resolves download URLs and deletes, ignoring a missing file', async () => {
    await expect(native.downloadUrl(PATH)).resolves.toBe('https://native/url');
    expect(nativeUrl).toHaveBeenCalledWith({ path: PATH });
    (nativeDelete as jest.Mock).mockRejectedValueOnce({ code: 'storage/object-not-found' });
    await expect(native.remove(PATH)).resolves.toBeUndefined();
  });
});

describe('photoStorage (web)', () => {
  it('uploads the image bytes as image/jpeg to the profile path', async () => {
    const blob = { size: 1234 };
    global.fetch = jest.fn(async () => ({ blob: async () => blob })) as unknown as typeof fetch;
    await web.upload(PATH, 'blob:http://localhost/abc');
    expect(global.fetch).toHaveBeenCalledWith('blob:http://localhost/abc');
    expect(webRef).toHaveBeenCalledWith({ name: 'web-storage' }, PATH);
    expect(uploadBytes).toHaveBeenCalledWith({ path: PATH }, blob, { contentType: 'image/jpeg' });
  });

  it('resolves download URLs and deletes, ignoring a missing file', async () => {
    await expect(web.downloadUrl(PATH)).resolves.toBe('https://web/url');
    expect(webUrl).toHaveBeenCalledWith({ path: PATH });
    (webDelete as jest.Mock).mockRejectedValueOnce({ code: 'storage/object-not-found' });
    await expect(web.remove(PATH)).resolves.toBeUndefined();
  });

  it('still reports other delete errors', async () => {
    (webDelete as jest.Mock).mockRejectedValueOnce({ code: 'storage/unauthorized' });
    await expect(web.remove(PATH)).rejects.toEqual({ code: 'storage/unauthorized' });
  });
});
