import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Spec 002: the only place that talks to expo-haptics. A no-op on web, and
// a failed call (e.g. a device without haptics) is swallowed — feedback is
// never worth an error.
function run(call: () => Promise<void>) {
  if (Platform.OS === 'web') return;
  call().catch(() => {});
}

export const haptics = {
  /** A picker or segment selection changed. */
  selection: () => run(() => Haptics.selectionAsync()),
  /** Stepper taps, "+" buttons. */
  light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Deleting a row. */
  medium: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** A successful save. */
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
