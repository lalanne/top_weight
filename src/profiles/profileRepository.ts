import {
  byNewest,
  countWorkouts,
  deleteWithWorkouts,
  toDate,
  type FirestoreFns,
} from '../data/firestoreFns';
import type { Profile, ProfileInput } from './types';

export const profilePhotoPath = (uid: string, profileId: string) =>
  `users/${uid}/profiles/${profileId}.jpg`;

const str = (v: unknown) => (typeof v === 'string' ? v : null);

// Spec 003: users/{uid}/profiles. Same write semantics as exerciseRepository.
export function createProfileRepository(fs: FirestoreFns) {
  const ref = (uid: string, id: string) => fs.doc(fs.db, 'users', uid, 'profiles', id);

  return {
    subscribe(uid: string, onChange: (list: Profile[]) => void, onError: (e: unknown) => void) {
      return fs.onSnapshot(
        fs.collection(fs.db, 'users', uid, 'profiles'),
        (snap) => {
          const list = snap.docs.map((d): Profile => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              name: String(data.name ?? ''),
              avatarIcon: str(data.avatarIcon),
              photoPath: str(data.photoPath),
              createdAt: toDate(data.createdAt),
            };
          });
          onChange(list.sort(byNewest));
        },
        onError,
      );
    },

    create(uid: string, id: string, input: ProfileInput) {
      return fs.setDoc(ref(uid, id), {
        name: input.name,
        avatarIcon: input.avatarIcon,
        photoPath: null,
        createdAt: fs.serverTimestamp(),
        updatedAt: fs.serverTimestamp(),
      });
    },

    update(uid: string, id: string, patch: Partial<ProfileInput & { photoPath: string | null }>) {
      return fs.updateDoc(ref(uid, id), { ...patch, updatedAt: fs.serverTimestamp() });
    },

    countWorkouts: (uid: string, id: string) => countWorkouts(fs, uid, 'profileId', id),

    /** Deletes the profile and its workouts. The photo is the caller's (Storage). */
    delete: (uid: string, id: string) =>
      deleteWithWorkouts(fs, uid, { collection: 'profiles', field: 'profileId', id }),
  };
}

export type ProfileRepository = ReturnType<typeof createProfileRepository>;
