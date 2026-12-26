import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';

// Placeholder until its spec is implemented (see specs/README.md).
export function RecordScreen() {
  return (
    <Screen title="Record" testID="record-screen">
      <EmptyState
        icon="plus-circle"
        title="Nothing to record yet"
        message="Profiles and exercises arrive with spec 003, the record form with spec 004."
      />
    </Screen>
  );
}
