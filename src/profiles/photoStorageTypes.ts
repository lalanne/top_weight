export type PhotoStorage = {
  upload(path: string, localUri: string): Promise<void>;
  downloadUrl(path: string): Promise<string>;
  /** Deletes the file; a file that's already gone is not an error. */
  remove(path: string): Promise<void>;
};

export const PHOTO_METADATA = { contentType: 'image/jpeg' };

export function ignoreNotFound(error: unknown) {
  if ((error as { code?: string })?.code !== 'storage/object-not-found') throw error;
}
