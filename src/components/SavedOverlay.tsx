import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, sizes, spacing, typography } from '../theme/tokens';

// Spec 004: the Swift app's "Saved!" confirmation.
export function SavedOverlay() {
  return (
    <View
      style={styles.overlay}
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      testID="saved-overlay"
    >
      <View style={styles.badge}>
        <MaterialCommunityIcons name="check-circle" size={sizes.iconLg} color={colors.success} />
        <Text style={styles.text}>Saved!</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.card,
    backgroundColor: colors.surfaceTranslucent,
  },
  text: { fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.ink },
});
