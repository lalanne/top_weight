import { useMemo, useState } from 'react';
import { Modal, SectionList, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { Screen } from '../components/Screen';
import { SwipeRow } from '../components/SwipeRow';
import { useExercisesStore } from '../exercises/store';
import { haptics } from '../haptics';
import { useProfilesStore } from '../profiles/store';
import { colors, spacing, typography } from '../theme/tokens';
import { formatTime, formatWorkoutSummary } from '../workouts/formatWorkoutSummary';
import { groupByDay } from '../workouts/groupByDay';
import { useWorkoutsStore } from '../workouts/store';
import { WorkoutEditor } from './WorkoutEditor';

// Spec 005: ports HistoryView. Every workout, grouped by day, newest
// first; tap or swipe → Edit to change it, swipe → Delete to remove it.
export function HistoryScreen() {
  const workouts = useWorkoutsStore((s) => s.workouts);
  const updateWorkout = useWorkoutsStore((s) => s.updateWorkout);
  const deleteWorkout = useWorkoutsStore((s) => s.deleteWorkout);
  const error = useWorkoutsStore((s) => s.error);
  const clearError = useWorkoutsStore((s) => s.clearError);
  const profiles = useProfilesStore((s) => s.profiles);
  const photoUrls = useProfilesStore((s) => s.photoUrls);
  const exercises = useExercisesStore((s) => s.exercises);
  const [editingId, setEditingId] = useState<string | null>(null);

  const profileById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);
  const exerciseById = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  const sections = useMemo(() => groupByDay(workouts, new Date()), [workouts]);
  const editing = workouts.find((w) => w.id === editingId) ?? null;
  const close = () => setEditingId(null);

  function remove(id: string) {
    haptics.medium();
    deleteWorkout(id);
  }

  return (
    <Screen title="History" testID="history-screen" scroll={false}>
      {error ? <ErrorBanner message={error} onDismiss={clearError} /> : null}
      {workouts.length === 0 ? (
        <EmptyState
          icon="dumbbell"
          title="No workouts yet"
          message="Your recorded workouts will appear here. Switch to the Record tab to add your first workout."
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(w) => w.id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.list}
          renderSectionHeader={({ section }) => (
            <View testID={`history-section-${section.key}`} style={styles.header}>
              <Text accessibilityRole="header" style={styles.headerText}>
                {section.title}
              </Text>
            </View>
          )}
          renderItem={({ item }) => {
            const profile = profileById.get(item.profileId) ?? null;
            const exercise = exerciseById.get(item.exerciseId) ?? null;
            const name = profile?.name ?? 'Unknown profile';
            const exerciseName = exercise?.name ?? 'Unknown exercise';
            const testID = `workout-row-${item.id}`;
            return (
              <SwipeRow
                onPress={() => setEditingId(item.id)}
                onEdit={() => setEditingId(item.id)}
                onDelete={() => remove(item.id)}
                label={`${name}, ${exerciseName}`}
                testID={testID}
              >
                <View style={styles.row}>
                  <ProfileAvatar
                    name={name}
                    photoUri={photoUrls[item.profileId] ?? null}
                    icon={profile?.avatarIcon ?? null}
                    testID={`${testID}-avatar`}
                  />
                  <View style={styles.flex}>
                    <View style={styles.line}>
                      <Text style={styles.name} numberOfLines={1}>
                        {name}
                      </Text>
                      <Text style={styles.time}>{formatTime(item.date)}</Text>
                    </View>
                    <Text style={styles.exercise} numberOfLines={1}>
                      {exerciseName}
                    </Text>
                    <Text style={styles.summary} testID={`workout-summary-${item.id}`}>
                      {formatWorkoutSummary(exercise?.type ?? 'strength', item)}
                    </Text>
                  </View>
                </View>
              </SwipeRow>
            );
          }}
        />
      )}

      <Modal
        visible={editing !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={close}
      >
        {editing ? (
          <WorkoutEditor
            workout={editing}
            profile={profileById.get(editing.profileId) ?? null}
            photoUri={photoUrls[editing.profileId] ?? null}
            exercise={exerciseById.get(editing.exerciseId) ?? null}
            onSave={(patch) => updateWorkout(editing.id, patch)}
            onClose={close}
          />
        ) : null}
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingBottom: spacing.lg },
  header: { paddingTop: spacing.md, paddingBottom: spacing.xs },
  headerText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  name: {
    flexShrink: 1,
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  time: { fontSize: typography.size.sm, color: colors.inkMuted },
  exercise: { fontSize: typography.size.sm, color: colors.inkSecondary },
  summary: { fontSize: typography.size.base, color: colors.ink },
});
