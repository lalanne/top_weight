import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';

// Placeholder until its spec is implemented (see specs/README.md).
export function CompareScreen() {
  return (
    <Screen title="Compare" testID="compare-screen">
      <EmptyState
        icon="chart-multiple"
        title="Nothing to compare yet"
        message="Record workouts for two or more people to compare them on an exercise."
      />
    </Screen>
  );
}
