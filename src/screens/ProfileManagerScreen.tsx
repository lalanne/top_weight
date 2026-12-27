import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { IconButton } from '../components/IconButton';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { Screen } from '../components/Screen';
import { useProfilesStore } from '../profiles/store';
import type { Profile } from '../profiles/types';
import { colors, sizes, spacing, typography } from '../theme/tokens';
import { ProfileEditor } from './ProfileEditor';

type Props = { onClose: () => void };

// Spec 003: today's UserManagerSheet. List → editor, in one screen.
export function ProfileManagerScreen({ onClose }: Props) {
  const profiles = useProfilesStore((s) => s.profiles);
  const photoUrls = useProfilesStore((s) => s.photoUrls);
  const error = useProfilesStore((s) => s.error);
  const clearError = useProfilesStore((s) => s.clearError);
  const [editing, setEditing] = useState<Profile | 'new' | null>(null);

  return (
    <Screen
      title={editing === 'new' ? 'New profile' : editing ? 'Edit profile' : 'Profiles'}
      testID="profile-manager"
      headerRight={
        <IconButton icon="close" label="Close" onPress={onClose} testID="profiles-close" />
      }
    >
      {error ? <ErrorBanner message={error} onDismiss={clearError} /> : null}

      {editing ? (
        <ProfileEditor
          key={editing === 'new' ? 'new' : editing.id}
          profile={editing === 'new' ? null : editing}
          photoUrl={editing === 'new' ? null : (photoUrls[editing.id] ?? null)}
          onDone={() => setEditing(null)}
        />
      ) : (
        <>
          {profiles.length === 0 ? (
            <EmptyState
              icon="account-multiple-plus"
              title="No profiles yet"
              message="Add one for each person you train with."
            />
          ) : (
            <Card>
              {profiles.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => setEditing(p)}
                  accessibilityRole="button"
                  accessibilityHint="Edit profile"
                  style={styles.row}
                  testID={`profile-row-${p.id}`}
                >
                  <ProfileAvatar
                    name={p.name}
                    photoUri={photoUrls[p.id] ?? null}
                    icon={p.avatarIcon}
                    size={sizes.touchTarget}
                    testID={`profile-row-${p.id}-avatar`}
                  />
                  <Text style={styles.name}>{p.name}</Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={sizes.iconSm}
                    color={colors.inkMuted}
                  />
                </Pressable>
              ))}
            </Card>
          )}
          <Button title="Add profile" onPress={() => setEditing('new')} testID="add-profile" />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.touchTarget,
    paddingVertical: spacing.xs,
  },
  name: { flex: 1, fontSize: typography.size.base, color: colors.ink },
});
