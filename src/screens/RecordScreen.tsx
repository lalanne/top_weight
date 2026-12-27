import { useEffect, useRef, useState } from 'react';
import { Keyboard, Modal, StyleSheet, Text, View } from 'react-native';

import { useAuthStore } from '../auth/store';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DateTimeField } from '../components/DateTimeField';
import { ErrorBanner } from '../components/ErrorBanner';
import { IconButton } from '../components/IconButton';
import { Picker } from '../components/Picker';
import { ProfileChips } from '../components/ProfileChips';
import { SavedOverlay } from '../components/SavedOverlay';
import { Screen } from '../components/Screen';
import { SegmentedControl } from '../components/SegmentedControl';
import { StepperField } from '../components/StepperField';
import { useExercisesStore } from '../exercises/store';
import { haptics } from '../haptics';
import { useProfilesStore } from '../profiles/store';
import { colors, spacing, typography } from '../theme/tokens';
import { loadLastUsed, saveLastUsed } from '../workouts/lastUsed';
import { useWorkoutsStore } from '../workouts/store';
import {
  canSave,
  defaultInput,
  FIELD_CONFIG,
  FIELDS,
  toWorkoutFields,
  type NumberField,
  type WorkoutInput,
} from '../workouts/workoutInput';
import { SAVE_ERROR } from '../workouts/workoutsStore';
import { AccountScreen } from './AccountScreen';
import { ExerciseManagerScreen } from './ExerciseManagerScreen';
import { ProfileManagerScreen } from './ProfileManagerScreen';

type Sheet = 'account' | 'profiles' | 'exercises' | null;

const SAVED_MS = 1200;

// Spec 004: ports the Swift RecordView. Profile → exercise → date →
// details → Save. Switching profile keeps everything else (the "next
// person, same exercise" flow); switching exercise resets the inputs.
export function RecordScreen() {
  const uid = useAuthStore((s) => s.user?.uid ?? null);
  const profiles = useProfilesStore((s) => s.profiles);
  const photoUrls = useProfilesStore((s) => s.photoUrls);
  const exercises = useExercisesStore((s) => s.exercises);
  const addWorkout = useWorkoutsStore((s) => s.addWorkout);
  const saveError = useWorkoutsStore((s) => s.error);
  const clearSaveError = useWorkoutsStore((s) => s.clearError);

  const [profileId, setProfileId] = useState<string | null>(null);
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [date, setDate] = useState(() => new Date());
  const [input, setInput] = useState<WorkoutInput>(() => defaultInput('strength'));
  const [inputFor, setInputFor] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const touched = useRef(false);

  const profile = profiles.find((p) => p.id === profileId) ?? null;
  const exercise = exercises.find((e) => e.id === exerciseId) ?? null;

  // Restore the last selection once, unless the user already picked.
  useEffect(() => {
    if (!uid) return;
    let active = true;
    loadLastUsed(uid).then((last) => {
      if (!active || touched.current) return;
      setProfileId(last.profileId);
      setExerciseId(last.exerciseId);
    });
    return () => {
      active = false;
    };
  }, [uid]);

  // A different exercise (or a changed type) starts from that type's
  // defaults. Adjusted while rendering, so the old values never show.
  const exerciseKey = exercise ? `${exercise.id}:${exercise.type}` : null;
  if (exercise && exerciseKey !== inputFor) {
    setInput(defaultInput(exercise.type));
    setInputFor(exerciseKey);
  }

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), SAVED_MS);
    return () => clearTimeout(timer);
  }, [saved]);

  function selectProfile(id: string) {
    touched.current = true;
    setProfileId(id);
    if (uid) void saveLastUsed(uid, { profileId: id });
  }

  function selectExercise(id: string) {
    touched.current = true;
    setExerciseId(id);
    if (uid) void saveLastUsed(uid, { exerciseId: id });
  }

  function changeDate(next: Date) {
    const now = new Date();
    setDate(next > now ? now : next);
  }

  const ready =
    profile !== null &&
    exercise !== null &&
    inputFor === exerciseKey &&
    canSave(exercise.type, input);

  function save() {
    if (!ready || !profile || !exercise) return;
    Keyboard.dismiss();
    setLocalError(null);
    try {
      addWorkout({
        profileId: profile.id,
        exerciseId: exercise.id,
        date,
        ...toWorkoutFields(exercise.type, input),
      });
    } catch {
      setLocalError(SAVE_ERROR);
      return;
    }
    haptics.success();
    setSaved(true);
    setDate(new Date());
  }

  const setField = (field: NumberField) => (value: number) =>
    setInput((current) => ({ ...current, [field]: value }));

  const error = localError ?? saveError;
  const close = () => setSheet(null);

  return (
    <View style={styles.flex}>
      <Screen
        title="Record"
        testID="record-screen"
        headerRight={
          <IconButton
            icon="account-circle"
            label="Account"
            onPress={() => setSheet('account')}
            testID="account-button"
          />
        }
      >
        {error ? (
          <ErrorBanner
            message={error}
            onDismiss={() => {
              setLocalError(null);
              clearSaveError();
            }}
          />
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.label}>Profile</Text>
            <IconButton
              icon="plus-circle"
              label="Manage profiles"
              onPress={() => setSheet('profiles')}
              testID="profile-add-button"
            />
          </View>
          {profiles.length > 0 ? (
            <ProfileChips
              profiles={profiles}
              photoUrls={photoUrls}
              selectedId={profile?.id ?? null}
              onSelect={selectProfile}
            />
          ) : (
            <Text style={styles.hint}>Add a profile for each person with +.</Text>
          )}
        </View>

        <View style={styles.row}>
          <View style={styles.flex}>
            <Picker
              label="Exercise"
              value={exercise?.id ?? null}
              options={exercises.map((e) => ({ value: e.id, label: e.name }))}
              onChange={selectExercise}
              placeholder="Choose an exercise"
              testID="exercise-picker"
            />
          </View>
          <IconButton
            icon="plus-circle"
            label="Manage exercises"
            onPress={() => setSheet('exercises')}
            testID="exercise-add-button"
          />
        </View>

        <DateTimeField
          label="Date & time"
          value={date}
          onChange={changeDate}
          maximumDate={new Date()}
          testID="date-field"
        />

        {exercise ? (
          <Card>
            <View style={styles.fields}>
              {FIELDS[exercise.type].map((field) =>
                field === 'isIndoor' ? (
                  <SegmentedControl<boolean>
                    key={field}
                    value={input.isIndoor}
                    options={[
                      { value: true, label: 'Indoors' },
                      { value: false, label: 'Outdoors' },
                    ]}
                    onChange={(isIndoor) => setInput((c) => ({ ...c, isIndoor }))}
                    testID="input-indoor"
                  />
                ) : (
                  <StepperField
                    key={field}
                    {...FIELD_CONFIG[field]}
                    value={input[field]}
                    onChange={setField(field)}
                    testID={`input-${field}`}
                  />
                ),
              )}
            </View>
          </Card>
        ) : null}

        <Button title="Save" onPress={save} disabled={!ready} testID="save-button" />
      </Screen>

      {saved ? <SavedOverlay /> : null}

      <Modal
        visible={sheet !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={close}
      >
        {sheet === 'account' ? <AccountScreen onClose={close} /> : null}
        {sheet === 'profiles' ? <ProfileManagerScreen onClose={close} /> : null}
        {sheet === 'exercises' ? <ExerciseManagerScreen onClose={close} /> : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { gap: spacing.xs },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
  },
  hint: { fontSize: typography.size.sm, color: colors.inkMuted },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  fields: { gap: spacing.md },
});
