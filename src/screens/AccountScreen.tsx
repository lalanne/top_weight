import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAuthStore } from '../auth/store';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { IconButton } from '../components/IconButton';
import { Screen } from '../components/Screen';
import { VersionStamp } from '../components/VersionStamp';
import { LegacyImportCard } from '../legacyImport/LegacyImportCard';
import { colors, spacing, typography } from '../theme/tokens';

type Props = { onClose: () => void };

// Spec 001: sign out and delete the account (App Store Guideline 5.1.1(v)).
// The delete confirmation is an inline step rather than Alert.alert, which
// does nothing on web.
export function AccountScreen({ onClose }: Props) {
  const email = useAuthStore((s) => s.user?.email ?? null);
  const signOut = useAuthStore((s) => s.signOut);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);

  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmDelete() {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
    } catch (e) {
      // A stale sign-in has already signed the user out (criterion 11), and
      // the sign-in screen carries the explanation. Anything else shows here.
      if ((e as { code?: string })?.code !== 'auth/requires-recent-login') {
        setError((e as { message?: string })?.message ?? 'Something went wrong.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      title="Account"
      testID="account-screen"
      headerRight={
        <IconButton icon="close" label="Close" onPress={onClose} testID="account-close" />
      }
    >
      <Card>
        <Text style={styles.label}>Signed in as</Text>
        <Text style={styles.value}>{email ?? 'Apple ID (email hidden)'}</Text>
      </Card>

      <LegacyImportCard />

      <Button title="Sign out" variant="secondary" onPress={signOut} testID="sign-out-button" />

      {confirming ? (
        <Card>
          <View style={styles.confirm} testID="delete-confirm">
            <Text style={styles.value}>Delete your account?</Text>
            <Text style={styles.body}>
              This permanently deletes every profile, exercise, workout and photo in this account,
              on every device. It can’t be undone.
            </Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button
              title="Delete everything"
              variant="destructive"
              onPress={confirmDelete}
              disabled={busy}
              testID="delete-confirm-button"
            />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setConfirming(false)}
              disabled={busy}
              testID="delete-cancel"
            />
          </View>
        </Card>
      ) : (
        <Button
          title="Delete account"
          variant="destructive"
          onPress={() => setConfirming(true)}
          testID="delete-account-button"
        />
      )}

      <VersionStamp />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: typography.size.sm, color: colors.inkSecondary },
  value: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  body: { fontSize: typography.size.base, color: colors.inkSecondary },
  error: { fontSize: typography.size.sm, color: colors.destructive },
  confirm: { gap: spacing.sm },
});
