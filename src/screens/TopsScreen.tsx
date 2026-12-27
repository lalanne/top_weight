import { useMemo } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { Screen } from '../components/Screen';
import { useExercisesStore } from '../exercises/store';
import type { Exercise } from '../exercises/types';
import { useProfilesStore } from '../profiles/store';
import type { Profile } from '../profiles/types';
import { colors, spacing, typography } from '../theme/tokens';
import { formatBest, formatMediumDate } from '../workouts/formatWorkoutSummary';
import type { PersonalBest } from '../workouts/personalBests';
import { usePersonalBests } from '../workouts/usePersonalBests';

type Row = PersonalBest & { exercise: Exercise };
type Section = { profile: Profile; data: Row[] };

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

// Spec 006: ports TopsView. One section per profile (by name), one row per
// exercise they've done (by name) with the best and when it was set.
export function TopsScreen() {
  const bests = usePersonalBests();
  const profiles = useProfilesStore((s) => s.profiles);
  const photoUrls = useProfilesStore((s) => s.photoUrls);
  const exercises = useExercisesStore((s) => s.exercises);

  const sections = useMemo((): Section[] => {
    const exerciseById = new Map(exercises.map((e) => [e.id, e]));
    return [...profiles]
      .sort(byName)
      .map((profile) => ({
        profile,
        data: bests
          .filter((b) => b.profileId === profile.id)
          .flatMap((b) => {
            const exercise = exerciseById.get(b.exerciseId);
            return exercise ? [{ ...b, exercise }] : [];
          })
          .sort((a, b) => byName(a.exercise, b.exercise)),
      }))
      .filter((s) => s.data.length > 0);
  }, [bests, profiles, exercises]);

  return (
    <Screen title="Tops" testID="tops-screen" scroll={false}>
      {sections.length === 0 ? (
        <EmptyState
          icon="trophy"
          title="No personal bests yet"
          message="Record workouts to see your top weights, reps, and distances here."
        />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(row) => `${row.profileId}/${row.exerciseId}`}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.list}
          renderSectionHeader={({ section }) => (
            <View testID={`tops-section-${section.profile.id}`} style={styles.header}>
              <ProfileAvatar
                name={section.profile.name}
                photoUri={photoUrls[section.profile.id] ?? null}
                icon={section.profile.avatarIcon}
                testID={`tops-section-${section.profile.id}-avatar`}
              />
              <Text accessibilityRole="header" style={styles.headerText}>
                {section.profile.name}
              </Text>
            </View>
          )}
          renderItem={({ item }) => {
            const id = `best-${item.profileId}-${item.exerciseId}`;
            return (
              <Card testID={id}>
                <Text style={styles.exercise}>{item.exercise.name}</Text>
                <Text style={styles.detail} testID={`${id}-detail`}>
                  {formatBest(item.exercise.type, item.workout)}
                </Text>
                <Text style={styles.date} testID={`${id}-date`}>
                  {formatMediumDate(item.workout.date)}
                </Text>
              </Card>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerText: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.ink,
  },
  exercise: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  detail: { fontSize: typography.size.base, color: colors.ink },
  date: { fontSize: typography.size.sm, color: colors.inkMuted },
  separator: { height: spacing.sm },
});
