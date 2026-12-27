import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { IconButton } from '../components/IconButton';
import { Picker } from '../components/Picker';
import { Screen } from '../components/Screen';
import { useExercisesStore } from '../exercises/store';
import { useProfilesStore } from '../profiles/store';
import { spacing } from '../theme/tokens';
import { AccountScreen } from './AccountScreen';
import { ExerciseManagerScreen } from './ExerciseManagerScreen';
import { ProfileManagerScreen } from './ProfileManagerScreen';

type Sheet = 'account' | 'profiles' | 'exercises' | null;

// Spec 003: profile and exercise pickers with "+" to manage each. The
// record form, remembering the last choice, and moving the account
// button into the profile header come with spec 004.
export function RecordScreen() {
  const profiles = useProfilesStore((s) => s.profiles);
  const exercises = useExercisesStore((s) => s.exercises);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const close = () => setSheet(null);

  return (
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
      <Card>
        <View style={styles.rows}>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Picker
                label="Profile"
                value={profiles.some((p) => p.id === profileId) ? profileId : null}
                options={profiles.map((p) => ({ value: p.id, label: p.name }))}
                onChange={setProfileId}
                placeholder="Choose a profile"
                testID="profile-picker"
              />
            </View>
            <IconButton
              icon="plus-circle"
              label="Manage profiles"
              onPress={() => setSheet('profiles')}
              testID="profile-add-button"
            />
          </View>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Picker
                label="Exercise"
                value={exercises.some((e) => e.id === exerciseId) ? exerciseId : null}
                options={exercises.map((e) => ({ value: e.id, label: e.name }))}
                onChange={setExerciseId}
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
        </View>
      </Card>

      <EmptyState
        icon="plus-circle"
        title="Recording comes next"
        message="The weight, reps and series form arrives with spec 004."
      />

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
    </Screen>
  );
}

const styles = StyleSheet.create({
  rows: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  flex: { flex: 1 },
});
