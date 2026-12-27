// Spec 008: one-time migration from Supabase to Firebase. Run by the
// developer, never shipped:
//
//   npm run migrate:supabase            # dry run (default): prints counts
//   npm run migrate:supabase -- --apply # writes, then verifies
//
// Environment (never committed): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
// FIREBASE_PROJECT_ID, and GOOGLE_APPLICATION_CREDENTIALS pointing at a
// Firebase Admin service-account key.
import { createClient } from '@supabase/supabase-js';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

import { fetchSupabaseData } from './migration/fetchSupabaseData';
import { runMigration } from './migration/runMigration';

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} (see the comment at the top of this script).`);
  return value;
}

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter((a) => a !== '--apply' && a !== '--dry-run');
  if (unknown.length) throw new Error(`Unknown option(s): ${unknown.join(' ')}`);
  const apply = args.includes('--apply') && !args.includes('--dry-run');

  const supabase = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const app = initializeApp({ projectId: env('FIREBASE_PROJECT_ID') });

  const data = await fetchSupabaseData(supabase);
  const { ok } = await runMigration({
    data,
    auth: getAuth(app),
    db: getFirestore(app),
    apply,
    log: (line) => console.log(line),
  });
  process.exit(ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
