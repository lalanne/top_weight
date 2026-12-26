export type Profile = {
  id: string;
  name: string;
  /** Key into AVATAR_ICONS (src/components/ProfileAvatar.tsx). */
  avatarIcon: string | null;
  /** Storage path of the photo, users/{uid}/profiles/{id}.jpg. */
  photoPath: string | null;
  createdAt: Date | null;
};

export type ProfileInput = { name: string; avatarIcon: string | null };
