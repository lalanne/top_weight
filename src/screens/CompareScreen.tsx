import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { carrySelection, exercisesWithWorkouts, profilesWhoDid } from '../charts/chartOptions';
import { seriesPoints } from '../charts/chartSeries';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { LineChart } from '../components/LineChart';
import { Picker } from '../components/Picker';
import { ProfileToggles } from '../components/ProfileToggles';
import { Screen } from '../components/Screen';
import { useExercisesStore } from '../exercises/store';
import { useProfilesStore } from '../profiles/store';
import { colors, typography } from '../theme/tokens';
import { CHART_UNIT } from '../workouts/metrics';
import { useWorkoutsStore } from '../workouts/store';

// Spec 007: ports CompareEvolutionView. The family on one exercise, a line
// per selected profile. Everyone who did it starts selected; changing the
// exercise keeps the selections that still apply.
export function CompareScreen() {
  const workouts = useWorkoutsStore((s) => s.workouts);
  const profiles = useProfilesStore((s) => s.profiles);
  const photoUrls = useProfilesStore((s) => s.photoUrls);
  const exercises = useExercisesStore((s) => s.exercises);
  const [exercisePick, setExercisePick] = useState<string | null>(null);
  /** null until the user changes something: everyone is selected. */
  const [selection, setSelection] = useState<string[] | null>(null);

  const exerciseOptions = useMemo(
    () => exercisesWithWorkouts(workouts, exercises),
    [workouts, exercises],
  );
  const exercise = exerciseOptions.find((e) => e.id === exercisePick) ?? exerciseOptions[0] ?? null;
  const candidates = useMemo(
    () => profilesWhoDid(workouts, profiles, exercise?.id ?? null),
    [workouts, profiles, exercise],
  );
  const candidateIds = candidates.map((p) => p.id);
  const selectedIds = selection
    ? selection.filter((id) => candidateIds.includes(id))
    : candidateIds;

  // Colors follow the candidate order, so a profile keeps its color while
  // others are toggled.
  const colorOf = (id: string) =>
    colors.chart[Math.max(0, candidateIds.indexOf(id)) % colors.chart.length];

  function changeExercise(id: string) {
    // An untouched selection stays "everyone"; a chosen one carries over.
    if (selection) {
      const next = profilesWhoDid(workouts, profiles, id).map((p) => p.id);
      setSelection(carrySelection(selectedIds, next));
    }
    setExercisePick(id);
  }

  function toggle(id: string) {
    setSelection(
      selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id],
    );
  }

  if (!exercise) {
    return (
      <Screen title="Compare" testID="compare-screen">
        <EmptyState
          icon="chart-multiple"
          title="Nothing to compare yet"
          message="Record the same exercise for a few people to compare them on one chart."
        />
      </Screen>
    );
  }

  const series = candidates
    .filter((p) => selectedIds.includes(p.id))
    .map((p) => ({
      id: p.id,
      color: colorOf(p.id),
      points: seriesPoints(workouts, exercise, p.id),
    }));

  return (
    <Screen title="Compare" testID="compare-screen">
      <Picker
        label="Exercise"
        value={exercise.id}
        options={exerciseOptions.map((e) => ({ value: e.id, label: e.name }))}
        onChange={changeExercise}
        testID="compare-exercise"
      />
      <ProfileToggles
        profiles={candidates}
        photoUrls={photoUrls}
        selectedIds={selectedIds}
        colorOf={colorOf}
        onToggle={toggle}
        testID="compare-profile"
      />
      <Card>
        {series.length > 0 ? (
          <LineChart series={series} unit={CHART_UNIT[exercise.type]} testID="compare-chart" />
        ) : (
          <Text style={styles.hint}>Choose who to compare above.</Text>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: typography.size.base, color: colors.inkMuted },
});
