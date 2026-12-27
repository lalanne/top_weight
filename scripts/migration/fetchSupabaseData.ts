import type { SupabaseClient } from '@supabase/supabase-js';

import type { SupabaseData } from './planMigration';

export const PAGE_SIZE = 1000;

type Page<T> = { data: T[] | null; error: { message: string } | null };

async function readTable<T>(client: SupabaseClient, table: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = (await client
      .from(table)
      .select('*')
      .range(from, from + PAGE_SIZE - 1)) as Page<T>;
    if (error) throw new Error(`Reading ${table} failed: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

// Spec 008: everything the migration needs, read with the service-role
// key (it bypasses row-level security). Supabase is only read.
export async function fetchSupabaseData(client: SupabaseClient): Promise<SupabaseData> {
  const users: SupabaseData['users'] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw new Error(`Listing users failed: ${error.message}`);
    users.push(...data.users.map((u) => ({ id: u.id, email: u.email ?? null })));
    if (data.users.length < PAGE_SIZE) break;
  }
  return {
    users,
    profiles: await readTable(client, 'profiles'),
    exercises: await readTable(client, 'exercises'),
    workouts: await readTable(client, 'workout_records'),
  };
}
