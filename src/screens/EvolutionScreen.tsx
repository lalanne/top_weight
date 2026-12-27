import { useMemo, useState } from 'react';

import { exercisesDoneBy, profilesWithWorkouts } from '../charts/chartOptions';
import { seriesPoints } from '../charts/chartSeries';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { LineChart } from '../components/LineChart';
import { Picker } from '../components/Picker';
import { Screen } from '../components/Screen';
import { useExercisesStore } from '../exercises/store';
import { useProfilesStore } from '../profiles/store';
import { colors } from '../theme/tokens';
import { CHART_UNIT } from '../workouts/metrics';
import { useWorkoutsStore } from '../workouts/store';

// Spec 007: ports EvolutionView. One profile's progress on one exercise.
// Only profiles with workouts, and only exercises that profile has done.
export function EvolutionScreen() {
  const workouts = useWorkoutsStore((s) => s.workouts);
  const profiles = useProfilesStore((s) => s.profiles);
  const exercises = useExercisesStore((s) => s.exercises);
  const [profilePick, setProfilePick] = useState<string | null>(null);
  const [exercisePick, setExercisePick] = useState<string | null>(null);

  const profileOptions = useMemo(
    () => profilesWithWorkouts(workouts, profiles),
    [workouts, profiles],
  );
  const profile = profileOptions.find((p) => p.id === profilePick) ?? profileOptions[0] ?? null;
  const exerciseOptions = useMemo(
    () => exercisesDoneBy(workouts, exercises, profile?.id ?? null),
    [workouts, exercises, profile],
  );
  const exercise = exerciseOptions.find((e) => e.id === exercisePick) ?? exerciseOptions[0] ?? null;
  const points = useMemo(
    () => (profile && exercise ? seriesPoints(workouts, exercise, profile.id) : []),
    [workouts, profile, exercise],
  );

  if (profileOptions.length === 0) {
    return (
      <Screen title="Evolution" testID="evolution-screen">
        <EmptyState
          icon="chart-line"
          title="No progress to show yet"
          message="Record a few workouts to see one person's progress on an exercise."
        />
      </Screen>
    );
  }

  return (
    <Screen title="Evolution" testID="evolution-screen">
      <Picker
        label="Profile"
        value={profile?.id ?? null}
        options={profileOptions.map((p) => ({ value: p.id, label: p.name }))}
        onChange={setProfilePick}
        testID="evolution-profile"
      />
      <Picker
        label="Exercise"
        value={exercise?.id ?? null}
        options={exerciseOptions.map((e) => ({ value: e.id, label: e.name }))}
        onChange={setExercisePick}
        testID="evolution-exercise"
      />
      {profile && exercise ? (
        <Card>
          <LineChart
            series={[{ id: profile.id, color: colors.chart[0], points }]}
            unit={CHART_UNIT[exercise.type]}
            testID="evolution-chart"
          />
        </Card>
      ) : null}
    </Screen>
  );
}
