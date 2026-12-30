import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseAsync } from 'expo-sqlite';

import { shrinkPhoto } from '../profiles/photo';
import { readLegacyStore, type LegacyData } from './readLegacyStore';

// Spec 012: the Swift app's SwiftData store, in the container the new app
// inherited (same bundle id). It's copied, with its WAL and shared-memory
// files, and only the copy is opened: the original is never touched.
const STORE = 'default.store';
const SIDE_FILES = ['', '-wal', '-shm'];

function storeDirectory() {
  return new Directory(Paths.document.parentDirectory, 'Library', 'Application Support');
}

function workDirectory() {
  return new Directory(Paths.cache, 'legacy-import');
}

/** expo-sqlite takes a plain path, not a file:// URI. */
function toPath(directory: Directory) {
  return decodeURIComponent(directory.uri.replace(/^file:\/\//, ''));
}

export async function loadLegacyStore(): Promise<LegacyData | null> {
  const source = storeDirectory();
  if (!new File(source, STORE).exists) return null;

  const work = workDirectory();
  if (work.exists) work.delete();
  work.create({ intermediates: true });
  for (const suffix of SIDE_FILES) {
    const file = new File(source, STORE + suffix);
    if (file.exists) file.copySync(new File(work, STORE + suffix));
  }

  const db = await openDatabaseAsync(STORE, { useNewConnection: true }, toPath(work));
  try {
    return await readLegacyStore({ all: (sql) => db.getAllAsync<Record<string, unknown>>(sql) });
  } finally {
    await db.closeAsync();
  }
}

/** The old JPEG, written to a file and shrunk like spec 003's photos. */
export async function preparePhoto(bytes: Uint8Array): Promise<string> {
  const dir = workDirectory();
  if (!dir.exists) dir.create({ intermediates: true });
  const file = new File(dir, `photo-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`);
  file.write(bytes);
  return shrinkPhoto(file.uri);
}
