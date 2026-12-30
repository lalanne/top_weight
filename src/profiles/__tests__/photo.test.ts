// Spec 003, criterion 3: pick, resize to ≤ 512 px, JPEG.
import * as Manipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { pickPhoto, resizeTarget, shrinkPhoto } from '../photo';

const mockContext = {
  resize: jest.fn(),
  renderAsync: jest.fn(),
};
const mockRendered = { saveAsync: jest.fn(async () => ({ uri: 'file:///out.jpg' })) };

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn(() => mockContext) },
  SaveFormat: { JPEG: 'jpeg' },
}));
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockContext.resize.mockReturnValue(mockContext);
  mockContext.renderAsync.mockResolvedValue(mockRendered);
});

describe('resizeTarget', () => {
  it('scales the longer side down to 512', () => {
    expect(resizeTarget(2000, 1000)).toEqual({ width: 512 });
    expect(resizeTarget(1000, 3000)).toEqual({ height: 512 });
    expect(resizeTarget(1024, 1024)).toEqual({ width: 512 });
  });

  it('leaves small images alone', () => {
    expect(resizeTarget(512, 300)).toBeNull();
    expect(resizeTarget(100, 100)).toBeNull();
  });
});

describe('pickPhoto', () => {
  it('picks a square-cropped image and saves it as a ≤ 512 px JPEG', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///in.heic', width: 3024, height: 3024 }],
    });

    await expect(pickPhoto('library')).resolves.toBe('file:///out.jpg');

    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    expect(Manipulator.ImageManipulator.manipulate).toHaveBeenCalledWith('file:///in.heic');
    expect(mockContext.resize).toHaveBeenCalledWith({ width: 512 });
    expect(mockRendered.saveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.7 });
  });

  it('re-encodes small images as JPEG without resizing', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///small.png', width: 200, height: 200 }],
    });
    await pickPhoto('library');
    expect(mockContext.resize).not.toHaveBeenCalled();
    expect(mockRendered.saveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.7 });
  });

  it('returns null when the user cancels', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: true,
      assets: null,
    });
    await expect(pickPhoto('library')).resolves.toBeNull();
  });

  it('asks for camera permission and reports a refusal', async () => {
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      granted: false,
    });
    await expect(pickPhoto('camera')).rejects.toEqual({ code: 'photo/camera-denied' });
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('takes a photo with the same crop options once permitted', async () => {
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      granted: true,
    });
    (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///cam.jpg', width: 4000, height: 3000 }],
    });
    await expect(pickPhoto('camera')).resolves.toBe('file:///out.jpg');
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
  });
});

// Spec 012: the previous version's stored photos go through the same step.
describe('shrinkPhoto', () => {
  it('scales a large image down to 512 px and saves it as JPEG', async () => {
    const original = { width: 1200, height: 900, saveAsync: jest.fn() };
    mockContext.renderAsync.mockResolvedValueOnce(original).mockResolvedValueOnce(mockRendered);

    await expect(shrinkPhoto('file:///old.jpg')).resolves.toBe('file:///out.jpg');

    expect(Manipulator.ImageManipulator.manipulate).toHaveBeenCalledWith('file:///old.jpg');
    expect(mockContext.resize).toHaveBeenCalledWith({ width: 512 });
    expect(mockRendered.saveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.7 });
    expect(original.saveAsync).not.toHaveBeenCalled();
  });

  it('re-encodes a small image without resizing', async () => {
    mockContext.renderAsync.mockResolvedValueOnce({ width: 300, height: 300, ...mockRendered });

    await expect(shrinkPhoto('file:///old.jpg')).resolves.toBe('file:///out.jpg');
    expect(mockContext.resize).not.toHaveBeenCalled();
    expect(mockRendered.saveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.7 });
  });
});
