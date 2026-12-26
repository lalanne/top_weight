import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme/tokens';
import { Button } from './Button';
import { Card } from './Card';

type Props = {
  name: string;
  /** Workouts that go with it; null while still counting. */
  workoutCount: number | null;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function deleteMessage(name: string, count: number) {
  const also =
    count === 0 ? '' : ` This also deletes ${count} ${count === 1 ? 'workout' : 'workouts'}.`;
  return `Delete ${name}?${also} It can’t be undone.`;
}

// Spec 003, criterion 6: an inline confirmation (Alert does nothing on
// web) that names how many workouts go with the profile or exercise.
export function ConfirmDelete({ name, workoutCount, busy, onConfirm, onCancel }: Props) {
  return (
    <Card>
      <View style={styles.body}>
        <Text style={styles.message} testID="delete-message">
          {workoutCount === null ? 'Counting workouts…' : deleteMessage(name, workoutCount)}
        </Text>
        <Button
          title="Delete"
          variant="destructive"
          onPress={onConfirm}
          disabled={busy || workoutCount === null}
          testID="delete-confirm-button"
        />
        <Button title="Cancel" variant="secondary" onPress={onCancel} testID="delete-cancel" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  message: { fontSize: typography.size.base, color: colors.ink },
});
