// What profilesStore and exercisesStore share: the signed-in uid, the
// live subscription, and error reporting for writes nobody waits on.
export const LOAD_ERROR = "Couldn't load your data. Please try again.";
export const WRITE_ERROR = "Couldn't save your change. Please try again.";

export function requireUid(uid: string | null): string {
  if (!uid) throw new Error('No signed-in account.');
  return uid;
}

/** Firestore write promises settle on server acknowledgement, which never
 * comes offline. The local cache already has the change, so don't wait:
 * only report a rejection (e.g. rules). */
export function track(write: Promise<unknown>, onError: (message: string) => void) {
  write.catch(() => onError(WRITE_ERROR));
}
