import { create } from 'zustand';

import { LOAD_ERROR, requireUid, track } from '../data/syncedStore';
import { validateName } from '../data/validateName';
import { profilePhotoPath, type ProfileRepository } from './profileRepository';
import type { PhotoStorage } from './photoStorageTypes';
import type { Profile } from './types';

export const PHOTO_UPLOAD_ERROR =
  "The profile was saved, but its photo couldn't be uploaded. Check your connection and try again.";

type ProfileForm = {
  name: string;
  avatarIcon: string | null;
  /** A newly picked photo (local URI from pickPhoto). */
  photoUri?: string;
  removePhoto?: boolean;
};

export type ProfilesStore = {
  profiles: Profile[];
  /** Download URLs by profile id, for profiles with a photo. */
  photoUrls: Record<string, string>;
  loaded: boolean;
  error: string | null;
  start(uid: string): void;
  stop(): void;
  addProfile(form: ProfileForm): Promise<string>;
  updateProfile(id: string, form: ProfileForm): Promise<void>;
  countWorkouts(id: string): Promise<number>;
  deleteProfile(id: string): Promise<void>;
  clearError(): void;
};

type Deps = { repo: ProfileRepository; photos: PhotoStorage; newId: () => string };

export function createProfilesStore({ repo, photos, newId }: Deps) {
  let uid: string | null = null;
  let unsubscribe: (() => void) | null = null;
  // Which photo path each resolved URL belongs to; refreshed after uploads.
  const resolved = new Map<string, string>();

  return create<ProfilesStore>()((set, get) => {
    const setError = (error: string) => set({ error });

    function resolvePhotoUrls(profiles: Profile[]) {
      for (const p of profiles) {
        if (!p.photoPath || resolved.get(p.id) === p.photoPath) continue;
        const path = p.photoPath;
        resolved.set(p.id, path);
        photos.downloadUrl(path).then(
          (url) => set({ photoUrls: { ...get().photoUrls, [p.id]: url } }),
          () => resolved.delete(p.id),
        );
      }
    }

    async function uploadPhoto(owner: string, id: string, localUri: string) {
      const path = profilePhotoPath(owner, id);
      try {
        await photos.upload(path, localUri);
      } catch {
        setError(PHOTO_UPLOAD_ERROR);
        return;
      }
      resolved.delete(id); // same path, new file: fetch a fresh URL
      track(repo.update(owner, id, { photoPath: path }), setError);
    }

    function checkedName(raw: string) {
      const name = validateName(raw);
      if (!name) throw new Error('A name is required.');
      return name;
    }

    return {
      profiles: [],
      photoUrls: {},
      loaded: false,
      error: null,

      start(nextUid) {
        get().stop();
        uid = nextUid;
        unsubscribe = repo.subscribe(
          nextUid,
          (profiles) => {
            set({ profiles, loaded: true });
            resolvePhotoUrls(profiles);
          },
          () => setError(LOAD_ERROR),
        );
      },

      stop() {
        unsubscribe?.();
        unsubscribe = null;
        uid = null;
        resolved.clear();
        set({ profiles: [], photoUrls: {}, loaded: false, error: null });
      },

      async addProfile(form) {
        const owner = requireUid(uid);
        const name = checkedName(form.name);
        const id = newId();
        track(repo.create(owner, id, { name, avatarIcon: form.avatarIcon }), setError);
        if (form.photoUri) await uploadPhoto(owner, id, form.photoUri);
        return id;
      },

      async updateProfile(id, form) {
        const owner = requireUid(uid);
        const name = checkedName(form.name);
        const current = get().profiles.find((p) => p.id === id);
        if (form.removePhoto && current?.photoPath) {
          track(
            repo.update(owner, id, { name, avatarIcon: form.avatarIcon, photoPath: null }),
            setError,
          );
          photos.remove(current.photoPath).catch(() => {});
          resolved.delete(id);
          const { [id]: _removed, ...rest } = get().photoUrls;
          set({ photoUrls: rest });
          return;
        }
        track(repo.update(owner, id, { name, avatarIcon: form.avatarIcon }), setError);
        if (form.photoUri) await uploadPhoto(owner, id, form.photoUri);
      },

      countWorkouts: (id) => repo.countWorkouts(requireUid(uid), id),

      async deleteProfile(id) {
        const owner = requireUid(uid);
        const photoPath = get().profiles.find((p) => p.id === id)?.photoPath ?? null;
        track(
          repo.delete(owner, id).then(() => (photoPath ? photos.remove(photoPath) : undefined)),
          setError,
        );
      },

      clearError: () => set({ error: null }),
    };
  });
}
