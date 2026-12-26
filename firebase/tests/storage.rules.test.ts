// Scaffold baseline for spec 001 criterion 9 (Storage half).
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { getBytes, ref, uploadString } from 'firebase/storage';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-top-weight',
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

afterEach(async () => {
  await testEnv.clearStorage();
});

const storage = (uid: string) => testEnv.authenticatedContext(uid).storage();
const PATH = 'users/alice/profiles/p1.jpg';

describe('storage users/{uid}/', () => {
  it('lets the owner upload and read', async () => {
    await assertSucceeds(uploadString(ref(storage('alice'), PATH), 'x'));
    await assertSucceeds(getBytes(ref(storage('alice'), PATH)));
  });

  it('denies another account and unauthenticated clients', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await uploadString(ref(ctx.storage(), PATH), 'x');
    });
    await assertFails(getBytes(ref(storage('bob'), PATH)));
    await assertFails(uploadString(ref(storage('bob'), PATH), 'y'));
    const anon = testEnv.unauthenticatedContext().storage();
    await assertFails(getBytes(ref(anon, PATH)));
  });

  it('denies everything outside users/', async () => {
    await assertFails(uploadString(ref(storage('alice'), 'public/x.txt'), 'x'));
  });
});
