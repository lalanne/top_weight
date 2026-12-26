import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '../theme/tokens';

type CardProps = {
  children: ReactNode;
  testID?: string;
};

// The "frosted panel" of the Swift app (its glassBackground helper). The
// one place that decides how a panel's surface looks: blur on iOS, a
// translucent fill elsewhere. Swapping in iOS 26 Liquid Glass later is a
// change to this file only (spec 002).
export function Card({ children, testID }: CardProps) {
  if (Platform.OS === 'ios') {
    return (
      <BlurView testID={testID} intensity={60} tint="light" style={[styles.base, styles.blur]}>
        {children}
      </BlurView>
    );
  }
  return (
    <View testID={testID} style={[styles.base, styles.translucent]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    overflow: 'hidden',
  },
  blur: { backgroundColor: colors.surfaceTranslucent },
  translucent: { backgroundColor: colors.surfaceTranslucent },
});
