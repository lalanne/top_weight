import type { LegacyData } from './readLegacyStore';

// Spec 012: the previous version was iOS-only, so there's never a store on
// web and no card is shown.
export async function loadLegacyStore(): Promise<LegacyData | null> {
  return null;
}

export async function preparePhoto(_bytes: Uint8Array): Promise<string> {
  throw new Error('There is no previous-version data on web.');
}
