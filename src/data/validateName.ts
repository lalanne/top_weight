// Spec 003, criterion 2: profile and exercise names. Firestore rules
// enforce the same bounds (firestore.rules, validName).
export const MAX_NAME_LENGTH = 50;

/** The trimmed name, or null when it's blank or too long (saving is disabled). */
export function validateName(raw: string): string | null {
  const name = raw.trim();
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) return null;
  return name;
}
