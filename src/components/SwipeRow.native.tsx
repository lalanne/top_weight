import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';

import { colors, spacing, typography } from '../theme/tokens';

export type SwipeRowProps = {
  children: ReactNode;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
  /** What the row is, for screen readers ("Dad, Bench press"). */
  label: string;
  testID?: string;
};

// Spec 005 (native): swipe left for Edit and Delete, as in the Swift app.
export function SwipeRow({ children, onPress, onEdit, onDelete, label, testID }: SwipeRowProps) {
  const ref = useRef<Swipeable>(null);
  const id = (suffix: string) => (testID ? `${testID}-${suffix}` : undefined);
  const action = (title: string, color: string, run: () => void, suffix: string) => (
    <Pressable
      testID={id(suffix)}
      onPress={() => {
        ref.current?.close();
        run();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${title} ${label}`}
      style={[styles.action, { backgroundColor: color }]}
    >
      <Text style={styles.actionText}>{title}</Text>
    </Pressable>
  );

  return (
    <Swipeable
      ref={ref}
      overshootRight={false}
      renderRightActions={() => (
        <>
          {action('Edit', colors.accent, onEdit, 'edit')}
          {action('Delete', colors.destructive, onDelete, 'delete')}
        </>
      )}
    >
      <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens the workout to edit. Swipe left for more."
        accessibilityActions={[
          { name: 'edit', label: 'Edit' },
          { name: 'delete', label: 'Delete' },
        ]}
        onAccessibilityAction={(e) =>
          e.nativeEvent.actionName === 'delete' ? onDelete() : onEdit()
        }
        style={styles.row}
      >
        {children}
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: colors.surface },
  action: { justifyContent: 'center', paddingHorizontal: spacing.lg },
  actionText: {
    color: colors.onAccent,
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
  },
});
