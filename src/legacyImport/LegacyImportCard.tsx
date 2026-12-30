import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { haptics } from '../haptics';
import { colors, spacing, typography } from '../theme/tokens';
import type { ImportResult } from './importLegacyData';
import { loadLegacyStore } from './legacyStore';
import type { LegacyData } from './readLegacyStore';
import { runImport } from './runImport';

// Spec 012: the Account screen's "Previous version" card. Shown only when
// this phone still has the Swift app's data.

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const summary = (profiles: number, exercises: number, workouts: number) =>
  `${count(profiles, 'profile')}, ${count(exercises, 'exercise')}, ${count(workouts, 'workout')}`;

export const UNREADABLE =
  'This phone has data from the previous version, but it couldn’t be read. Nothing was changed.';
export const IMPORT_FAILED = 'The import didn’t finish. Please try again.';

type State =
  | { kind: 'loading' }
  | { kind: 'none' }
  | { kind: 'unreadable' }
  | { kind: 'ready'; data: LegacyData; result: ImportResult | null; busy: boolean; error: boolean };

function resultText(r: ImportResult) {
  const parts = [`Imported ${summary(r.profiles, r.exercises, r.workouts)}.`];
  if (r.skippedWorkouts) {
    parts.push(
      `${count(r.skippedWorkouts, 'workout')} without a profile or exercise ${r.skippedWorkouts === 1 ? 'was' : 'were'} skipped.`,
    );
  }
  if (r.failedPhotos) {
    parts.push(
      `${count(r.failedPhotos, 'photo')} couldn’t be uploaded. Check your connection and import again.`,
    );
  }
  return parts.join(' ');
}

export function LegacyImportCard() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let live = true;
    loadLegacyStore().then(
      (data) => {
        if (!live) return;
        setState(
          data
            ? { kind: 'ready', data, result: null, busy: false, error: false }
            : { kind: 'none' },
        );
      },
      () => live && setState({ kind: 'unreadable' }),
    );
    return () => {
      live = false;
    };
  }, []);

  if (state.kind === 'loading' || state.kind === 'none') return null;

  if (state.kind === 'unreadable') {
    return (
      <Card testID="legacy-import">
        <Text style={styles.title}>Previous version</Text>
        <Text style={styles.body}>{UNREADABLE}</Text>
      </Card>
    );
  }

  const { data, result, busy, error } = state;

  async function onImport() {
    setState({ kind: 'ready', data, result, busy: true, error: false });
    try {
      const done = await runImport(data);
      haptics.success();
      setState({ kind: 'ready', data, result: done, busy: false, error: false });
    } catch {
      setState({ kind: 'ready', data, result, busy: false, error: true });
    }
  }

  return (
    <Card testID="legacy-import">
      <View style={styles.content}>
        <Text style={styles.title}>Previous version</Text>
        <Text style={styles.body}>
          {result
            ? resultText(result)
            : `This phone has data from the previous version: ${summary(
                data.profiles.length,
                data.exercises.length,
                data.workouts.length,
              )}.`}
        </Text>
        {error ? <Text style={styles.error}>{IMPORT_FAILED}</Text> : null}
        <Button
          title={busy ? 'Importing…' : result ? 'Import again' : 'Import'}
          variant={result ? 'secondary' : 'primary'}
          onPress={onImport}
          disabled={busy}
          testID="legacy-import-button"
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm },
  title: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  body: { fontSize: typography.size.base, color: colors.inkSecondary },
  error: { fontSize: typography.size.sm, color: colors.destructive },
});
