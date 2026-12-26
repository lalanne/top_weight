import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AvatarChooser } from '../components/AvatarChooser';
import { Button } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { Input } from '../components/Input';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { validateName } from '../data/validateName';
import { haptics } from '../haptics';
import { pickPhoto } from '../profiles/photo';
import { useProfilesStore } from '../profiles/store';
import type { Profile } from '../profiles/types';
import { colors, sizes, spacing, typography } from '../theme/tokens';

type Props = {
  /** null to add a new profile. */
  profile: Profile | null;
  photoUrl: string | null;
  onDone: () => void;
};

const PHOTO_ERRORS: Record<string, string> = {
  'photo/camera-denied': 'Allow camera access in Settings to take a profile picture.',
};

// Spec 003: name, preset avatar or photo; delete with the workout count.
export function ProfileEditor({ profile, photoUrl, onDone }: Props) {
  const addProfile = useProfilesStore((s) => s.addProfile);
  const updateProfile = useProfilesStore((s) => s.updateProfile);
  const countWorkouts = useProfilesStore((s) => s.countWorkouts);
  const deleteProfile = useProfilesStore((s) => s.deleteProfile);

  const [name, setName] = useState(profile?.name ?? '');
  const [avatarIcon, setAvatarIcon] = useState<string | null>(profile?.avatarIcon ?? null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [workoutCount, setWorkoutCount] = useState<number | null>(null);

  const shownPhoto = photoUri ?? (removePhoto ? null : photoUrl);
  const canSave = validateName(name) !== null && !busy;

  async function choosePhoto(source: 'library' | 'camera') {
    setError(null);
    try {
      const uri = await pickPhoto(source);
      if (uri) {
        setPhotoUri(uri);
        setRemovePhoto(false);
      }
    } catch (e) {
      setError(PHOTO_ERRORS[(e as { code?: string })?.code ?? ''] ?? "Couldn't open that photo.");
    }
  }

  async function save() {
    if (!canSave) return;
    setBusy(true);
    const form = {
      name,
      avatarIcon,
      ...(photoUri ? { photoUri } : {}),
      ...(removePhoto ? { removePhoto: true } : {}),
    };
    try {
      if (profile) await updateProfile(profile.id, form);
      else await addProfile(form);
      haptics.success();
      onDone();
    } catch {
      setError('Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  async function startDelete() {
    if (!profile) return;
    setDeleting(true);
    setWorkoutCount(null);
    try {
      setWorkoutCount(await countWorkouts(profile.id));
    } catch {
      setDeleting(false);
      setError("Couldn't count this profile's workouts. Check your connection and try again.");
    }
  }

  async function confirmDelete() {
    if (!profile) return;
    await deleteProfile(profile.id);
    haptics.medium();
    onDone();
  }

  return (
    <View style={styles.editor}>
      <View style={styles.preview}>
        <ProfileAvatar
          name={name}
          photoUri={shownPhoto}
          icon={avatarIcon}
          size={sizes.iconLg * 2}
          testID="profile-preview"
        />
      </View>

      <Input label="Name" value={name} onChangeText={setName} testID="profile-name" />

      <Text style={styles.label}>Avatar</Text>
      <AvatarChooser value={avatarIcon} onChange={setAvatarIcon} />

      <Text style={styles.label}>Photo</Text>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button
            title="Choose photo"
            variant="secondary"
            onPress={() => choosePhoto('library')}
            testID="photo-library"
          />
        </View>
        <View style={styles.flex}>
          <Button
            title="Take photo"
            variant="secondary"
            onPress={() => choosePhoto('camera')}
            testID="photo-camera"
          />
        </View>
      </View>
      {shownPhoto ? (
        <Button
          title="Remove photo"
          variant="secondary"
          onPress={() => {
            setPhotoUri(null);
            setRemovePhoto(Boolean(profile?.photoPath));
          }}
          testID="photo-remove"
        />
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        title={profile ? 'Save' : 'Add profile'}
        onPress={save}
        disabled={!canSave}
        testID="profile-save"
      />
      <Button title="Cancel" variant="secondary" onPress={onDone} testID="profile-cancel" />

      {profile && !deleting ? (
        <Button
          title="Delete profile"
          variant="destructive"
          onPress={startDelete}
          testID="profile-delete"
        />
      ) : null}
      {profile && deleting ? (
        <ConfirmDelete
          name={profile.name}
          workoutCount={workoutCount}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { gap: spacing.md },
  preview: { alignItems: 'center' },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
  },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  error: { fontSize: typography.size.sm, color: colors.destructive },
});
