import { randomUUID } from 'expo-crypto';

// Document ids are UUID strings, so ids migrated from Supabase (spec 008)
// keep their form.
export const newId = () => randomUUID();
