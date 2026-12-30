import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

// Spec 003, criterion 3: photos are cropped square, scaled to at most
// 512 px and re-encoded as JPEG on the device before upload. Works on
// iOS, Android and web (expo-image-manipulator uses a canvas there).
export const MAX_PHOTO_PX = 512;
const JPEG_QUALITY = 0.7;

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 1,
};

export function resizeTarget(width: number, height: number, max = MAX_PHOTO_PX) {
  if (width <= max && height <= max) return null;
  return width >= height ? { width: max } : { height: max };
}

/** Returns a local URI of the processed JPEG, or null if the user cancelled. */
export async function pickPhoto(source: 'library' | 'camera'): Promise<string | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw { code: 'photo/camera-denied' };
  }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
  if (result.canceled || !result.assets?.[0]) return null;

  const asset = result.assets[0];
  let context = ImageManipulator.manipulate(asset.uri);
  const target = resizeTarget(asset.width, asset.height);
  if (target) context = context.resize(target);
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return saved.uri;
}

/** Spec 012: an existing image file (the previous version's stored
 * photo), scaled to at most 512 px and re-encoded as JPEG like a picked one. */
export async function shrinkPhoto(uri: string): Promise<string> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const target = resizeTarget(original.width, original.height);
  const image = target
    ? await ImageManipulator.manipulate(uri).resize(target).renderAsync()
    : original;
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return saved.uri;
}
