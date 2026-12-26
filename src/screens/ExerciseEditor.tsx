import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { Input } from '../components/Input';
import { SegmentedControl } from '../components/SegmentedControl';
import { validateName } from '../data/validateName';
import { EXERCISE_TYPES, type ExerciseType } from '../exercises/exerciseType';
import { useExercisesStore } from '../exercises/store';
import type { Exercise } from '../exercises/types';
import { haptics } from '../haptics';
import { colors, spacing, typography } from '../theme/tokens';

type Props = { exercise: Exercise | null; onDone: () => void };

const TYPE_HELP =
  'Strength: weight, reps, series. Distance: km + indoor/outdoor. Reps only: repetitions and series. Timed: seconds and series (e.g. dead hangs, planks).';

// Spec 003: name and type; changing the type of an existing exercise is
// allowed (its workouts are scored under the new type from then on).
export function ExerciseEditor({ exercise, onDone }: Props) {
  const addExercise = useExercisesStore((s) => s.addExercise);
  const updateExercise = useExercisesStore((s) => s.updateExercise);
  const countWorkouts = useExercisesStore((s) => s.countWorkouts);
  const deleteExercise = useExercisesStore((s) => s.deleteExercise);

  const [name, setName] = useState(exercise?.name ?? '');
  const [type, setType] = useState<ExerciseType>(exercise?.type ?? 'strength');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [workoutCount, setWorkoutCount] = useState<number | null>(null);

  const canSave = validateName(name) !== null;

  async function save() {
    if (!canSave) return;
    try {
      if (exercise) await updateExercise(exercise.id, { name, type });
      else await addExercise({ name, type });
      haptics.success();
      onDone();
    } catch {
      setError('Something went wrong. Please try again.');
    }
  }

  async function startDelete() {
    if (!exercise) return;
    setDeleting(true);
    setWorkoutCount(null);
    try {
      setWorkoutCount(await countWorkouts(exercise.id));
    } catch {
      setDeleting(false);
      setError("Couldn't count this exercise's workouts. Check your connection and try again.");
    }
  }

  async function confirmDelete() {
    if (!exercise) return;
    await deleteExercise(exercise.id);
    haptics.medium();
    onDone();
  }

  return (
    <View style={styles.editor}>
      <Input label="Name" value={name} onChangeText={setName} testID="exercise-name" />
      <Text style={styles.label}>Type</Text>
      <SegmentedControl<ExerciseType>
        value={type}
        options={EXERCISE_TYPES}
        onChange={setType}
        testID="exercise-type"
      />
      <Text style={styles.help}>{TYPE_HELP}</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        title={exercise ? 'Save' : 'Add exercise'}
        onPress={save}
        disabled={!canSave}
        testID="exercise-save"
      />
      <Button title="Cancel" variant="secondary" onPress={onDone} testID="exercise-cancel" />

      {exercise && !deleting ? (
        <Button
          title="Delete exercise"
          variant="destructive"
          onPress={startDelete}
          testID="exercise-delete"
        />
      ) : null}
      {exercise && deleting ? (
        <ConfirmDelete
          name={exercise.name}
          workoutCount={workoutCount}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { gap: spacing.md },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
  },
  help: { fontSize: typography.size.sm, color: colors.inkSecondary },
  error: { fontSize: typography.size.sm, color: colors.destructive },
});
