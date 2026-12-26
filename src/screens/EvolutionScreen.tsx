import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';

// Placeholder until its spec is implemented (see specs/README.md).
export function EvolutionScreen() {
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
