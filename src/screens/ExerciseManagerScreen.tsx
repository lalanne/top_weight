import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { IconButton } from '../components/IconButton';
import { Screen } from '../components/Screen';
import { EXERCISE_TYPES } from '../exercises/exerciseType';
import { useExercisesStore } from '../exercises/store';
import type { Exercise } from '../exercises/types';
import { colors, sizes, spacing, typography } from '../theme/tokens';
import { ExerciseEditor } from './ExerciseEditor';

type Props = { onClose: () => void };

const typeLabel = (type: Exercise['type']) =>
  EXERCISE_TYPES.find((t) => t.value === type)?.label ?? '';

// Spec 003: today's ExerciseManagerSheet.
export function ExerciseManagerScreen({ onClose }: Props) {
  const exercises = useExercisesStore((s) => s.exercises);
  const error = useExercisesStore((s) => s.error);
  const clearError = useExercisesStore((s) => s.clearError);
  const [editing, setEditing] = useState<Exercise | 'new' | null>(null);

  return (
    <Screen
      title={editing === 'new' ? 'New exercise' : editing ? 'Edit exercise' : 'Exercises'}
      testID="exercise-manager"
      headerRight={
        <IconButton icon="close" label="Close" onPress={onClose} testID="exercises-close" />
      }
    >
      {error ? <ErrorBanner message={error} onDismiss={clearError} /> : null}

      {editing ? (
        <ExerciseEditor
          key={editing === 'new' ? 'new' : editing.id}
          exercise={editing === 'new' ? null : editing}
          onDone={() => setEditing(null)}
        />
      ) : (
        <>
          {exercises.length === 0 ? (
            <EmptyState
              icon="dumbbell"
              title="No exercises yet"
              message="Add an exercise once and log it for everyone."
            />
          ) : (
            <Card>
              {exercises.map((e) => (
                <Pressable
                  key={e.id}
                  onPress={() => setEditing(e)}
                  accessibilityRole="button"
                  accessibilityHint="Edit exercise"
                  style={styles.row}
                  testID={`exercise-row-${e.id}`}
                >
                  <View style={styles.text}>
                    <Text style={styles.name}>{e.name}</Text>
                    <Text style={styles.type}>{typeLabel(e.type)}</Text>
                  </View>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={sizes.iconSm}
                    color={colors.inkMuted}
                  />
                </Pressable>
              ))}
            </Card>
          )}
          <Button title="Add exercise" onPress={() => setEditing('new')} testID="add-exercise" />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.touchTarget,
    paddingVertical: spacing.xs,
  },
  text: { flex: 1 },
  name: { fontSize: typography.size.base, color: colors.ink },
  type: { fontSize: typography.size.sm, color: colors.inkSecondary },
});
