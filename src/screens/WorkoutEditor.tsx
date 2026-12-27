import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { DateTimeField } from '../components/DateTimeField';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { Screen } from '../components/Screen';
import type { Exercise } from '../exercises/types';
import { haptics } from '../haptics';
import type { Profile } from '../profiles/types';
import { colors, spacing, typography } from '../theme/tokens';
import type { Workout, WorkoutPatch } from '../workouts/types';
import {
  canSave,
  defaultInput,
  toWorkoutFields,
  type WorkoutInput,
} from '../workouts/workoutInput';
import { WorkoutInputs } from './WorkoutInputs';

type Props = {
  workout: Workout;
  profile: Profile | null;
  photoUri: string | null;
  exercise: Exercise | null;
  onSave: (patch: WorkoutPatch) => void;
  onClose: () => void;
};

/** The workout's values, with the type's defaults for fields it lacks
 * (e.g. its exercise changed type since). */
function initialInput(workout: Workout, input: WorkoutInput): WorkoutInput {
  const pick = <K extends keyof WorkoutInput>(k: K) => (workout[k] ?? input[k]) as WorkoutInput[K];
  return {
    weight: pick('weight'),
    reps: pick('reps'),
    series: pick('series'),
    distance: pick('distance'),
    isIndoor: pick('isIndoor'),
    seconds: pick('seconds'),
  };
}

// Spec 005: ports EditWorkoutSheet. Date and the type's inputs can change;
// profile and exercise are shown but fixed (delete and re-log to move a set).
export function WorkoutEditor({ workout, profile, photoUri, exercise, onSave, onClose }: Props) {
  const type = exercise?.type ?? 'strength';
  const [date, setDate] = useState(workout.date);
  const [input, setInput] = useState(() => initialInput(workout, defaultInput(type)));

  function changeDate(next: Date) {
    const now = new Date();
    setDate(next > now ? now : next);
  }

  function save() {
    onSave({ date, ...toWorkoutFields(type, input) });
    haptics.success();
    onClose();
  }

  return (
    <Screen title="Edit workout" testID="workout-editor">
      <View style={styles.who}>
        <ProfileAvatar
          name={profile?.name ?? '?'}
          photoUri={photoUri}
          icon={profile?.avatarIcon ?? null}
          testID="edit-avatar"
        />
        <View style={styles.flex}>
          <Text style={styles.name}>{profile?.name ?? 'Unknown profile'}</Text>
          <Text style={styles.exercise}>{exercise?.name ?? 'Unknown exercise'}</Text>
        </View>
      </View>
      <DateTimeField
        label="Date & time"
        value={date}
        onChange={changeDate}
        maximumDate={new Date()}
        testID="edit-date-field"
      />
      <WorkoutInputs type={type} input={input} onChange={setInput} />
      <Button title="Save" onPress={save} disabled={!canSave(type, input)} testID="edit-save" />
      <Button title="Cancel" variant="secondary" onPress={onClose} testID="edit-cancel" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.ink },
  exercise: { fontSize: typography.size.base, color: colors.inkSecondary },
});
