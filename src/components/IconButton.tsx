import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, sizes } from '../theme/tokens';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type Props = {
  icon: IconName;
  /** Spoken by screen readers; there's no visible text. */
  label: string;
  onPress: () => void;
  color?: string;
  testID?: string;
};

// A bare icon with a full-size touch target (close, add, account).
export function IconButton({ icon, label, onPress, color = colors.accent, testID }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.target, pressed && styles.pressed]}
      testID={testID}
    >
      <MaterialCommunityIcons name={icon} size={sizes.iconMd} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});
