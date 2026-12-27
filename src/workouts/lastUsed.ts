import AsyncStorage from '@react-native-async-storage/async-storage';

// Spec 004, criterion 5: the last selected profile and exercise, kept on
// this device (not in Firestore), per account.
export type LastUsed = { profileId: string | null; exerciseId: string | null };

const EMPTY: LastUsed = { profileId: null, exerciseId: null };
const key = (uid: string) => `topWeight.lastUsed.${uid}`;

export async function loadLastUsed(uid: string): Promise<LastUsed> {
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<LastUsed>;
    return {
      profileId: typeof parsed.profileId === 'string' ? parsed.profileId : null,
      exerciseId: typeof parsed.exerciseId === 'string' ? parsed.exerciseId : null,
    };
  } catch {
    return EMPTY;
  }
}

// Saves run one after another: picking a profile and then an exercise
// starts two read-modify-writes, and overlapping ones would drop the first.
let queue: Promise<void> = Promise.resolve();

export function saveLastUsed(uid: string, patch: Partial<LastUsed>): Promise<void> {
  queue = queue.then(async () => {
    const current = await loadLastUsed(uid);
    await AsyncStorage.setItem(key(uid), JSON.stringify({ ...current, ...patch })).catch(() => {});
  });
  return queue;
}
