import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing } from '../theme/tokens';
import { IconButton } from './IconButton';
import type { SwipeRowProps } from './SwipeRow.native';

// Spec 005 (web): no swipe with a mouse, so Edit and Delete are buttons
// at the end of the row.
export function SwipeRow({ children, onPress, onEdit, onDelete, label, testID }: SwipeRowProps) {
  const id = (suffix: string) => (testID ? `${testID}-${suffix}` : undefined);
  return (
    <View style={styles.row}>
      <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={styles.main}
      >
        {children}
      </Pressable>
      <IconButton icon="pencil" label={`Edit ${label}`} onPress={onEdit} testID={id('edit')} />
      <IconButton
        icon="trash-can-outline"
        label={`Delete ${label}`}
        onPress={onDelete}
        color={colors.destructive}
        testID={id('delete')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    paddingRight: spacing.sm,
  },
  main: { flex: 1 },
});
