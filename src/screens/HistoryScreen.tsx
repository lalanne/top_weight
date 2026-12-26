import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';

// Placeholder until its spec is implemented (see specs/README.md).
export function HistoryScreen() {
  return (
    <Screen title="History" testID="history-screen">
      <EmptyState
        icon="dumbbell"
        title="No workouts yet"
        message="Your recorded workouts will appear here. Switch to the Record tab to add your first workout."
      />
    </Screen>
  );
}
