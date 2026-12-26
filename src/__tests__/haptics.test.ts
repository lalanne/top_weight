// Spec 002, criterion 4: haptics are one helper, a no-op on web.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));

import { haptics } from '../haptics';

const setOS = (os: string) =>
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
const original = Platform.OS;

afterEach(() => {
  setOS(original);
  jest.clearAllMocks();
});

describe('haptics', () => {
  it('maps each helper to the exact expo-haptics call on native', () => {
    setOS('ios');
    haptics.selection();
    haptics.light();
    haptics.medium();
    haptics.success();
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(1, 'light');
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(2, 'medium');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
  });

  it('is a no-op on web and never throws (criterion 4)', () => {
    setOS('web');
    expect(() => {
      haptics.selection();
      haptics.light();
      haptics.medium();
      haptics.success();
    }).not.toThrow();
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('swallows a rejected haptic call (devices without a Taptic Engine)', async () => {
    setOS('ios');
    (Haptics.selectionAsync as jest.Mock).mockReturnValueOnce(Promise.reject(new Error('nope')));
    expect(() => haptics.selection()).not.toThrow();
    await Promise.resolve();
  });
});
