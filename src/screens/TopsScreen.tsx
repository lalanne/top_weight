import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';

// Placeholder until its spec is implemented (see specs/README.md).
export function TopsScreen() {
  return (
    <Screen title="Tops" testID="tops-screen">
      <EmptyState
        icon="trophy"
        title="No personal bests yet"
        message="Record workouts to see your top weights, reps, and distances here."
      />
    </Screen>
  );
}
