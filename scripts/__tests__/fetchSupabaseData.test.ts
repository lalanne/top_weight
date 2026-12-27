// Spec 008: reading everything from Supabase, page by page (read only).
import { fetchSupabaseData, PAGE_SIZE } from '../migration/fetchSupabaseData';

function fakeClient(tables: Record<string, object[]>, users: object[]) {
  const ranges: string[] = [];
  return {
    ranges,
    auth: {
      admin: {
        listUsers: async ({ page, perPage }: { page: number; perPage: number }) => ({
          data: { users: users.slice((page - 1) * perPage, page * perPage) },
          error: null,
        }),
      },
    },
    from: (table: string) => ({
      select: (columns: string) => ({
        range: async (from: number, to: number) => {
          ranges.push(`${table}:${columns}:${from}-${to}`);
          if (table === 'broken') return { data: null, error: { message: 'boom' } };
          return { data: tables[table].slice(from, to + 1), error: null };
        },
      }),
    }),
  };
}

describe('fetchSupabaseData', () => {
  it('reads all pages of users and every table', async () => {
    const many = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => ({ id: `w${i}` }));
    const users = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => ({
      id: `u${i}`,
      email: `u${i}@x.com`,
      phone: '',
    }));
    const client = fakeClient(
      { profiles: [{ id: 'p1' }], exercises: [], workout_records: many },
      users,
    );
    const data = await fetchSupabaseData(client as never);
    expect(data.users).toHaveLength(PAGE_SIZE + 1);
    expect(data.users[0]).toEqual({ id: 'u0', email: 'u0@x.com' });
    expect(data.profiles).toEqual([{ id: 'p1' }]);
    expect(data.workouts).toHaveLength(PAGE_SIZE + 3);
    expect(client.ranges).toContain(`workout_records:*:0-${PAGE_SIZE - 1}`);
    expect(client.ranges).toContain(`workout_records:*:${PAGE_SIZE}-${2 * PAGE_SIZE - 1}`);
  });

  it('stops with a clear error when Supabase refuses', async () => {
    const client = fakeClient({ profiles: [] }, []);
    const broken = { ...client, from: () => fakeClient({}, []).from('broken') };
    await expect(fetchSupabaseData(broken as never)).rejects.toThrow(/profiles.*boom/);
  });
});
