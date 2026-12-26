// Scaffold baseline for spec 001 criterion 9 (Storage half).
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { deleteObject, getBytes, ref, uploadBytes, uploadString } from 'firebase/storage';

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
const JPEG = { contentType: 'image/jpeg' };

describe('storage users/{uid}/', () => {
  it('lets the owner upload and read', async () => {
    await assertSucceeds(uploadString(ref(storage('alice'), PATH), 'x', 'raw', JPEG));
    await assertSucceeds(getBytes(ref(storage('alice'), PATH)));
  });

  it('denies another account and unauthenticated clients', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await uploadString(ref(ctx.storage(), PATH), 'x');
    });
    await assertFails(getBytes(ref(storage('bob'), PATH)));
    await assertFails(uploadString(ref(storage('bob'), PATH), 'y', 'raw', JPEG));
    const anon = testEnv.unauthenticatedContext().storage();
    await assertFails(getBytes(ref(anon, PATH)));
  });

  it('denies everything outside users/', async () => {
    await assertFails(uploadString(ref(storage('alice'), 'public/x.txt'), 'x', 'raw', JPEG));
  });
});

// Spec 003, criterion 8: profile photos are images under 2 MB.
describe('storage users/{uid}/profiles/', () => {
  it('rejects uploads that are not images', async () => {
    await assertFails(
      uploadString(ref(storage('alice'), PATH), 'x', 'raw', { contentType: 'text/plain' }),
    );
    await assertFails(uploadString(ref(storage('alice'), PATH), 'x'));
  });

  it('accepts an image just under 2 MB and rejects one at 2 MB', async () => {
    const under = new Uint8Array(2 * 1024 * 1024 - 1);
    const at = new Uint8Array(2 * 1024 * 1024);
    await assertSucceeds(uploadBytes(ref(storage('alice'), PATH), under, JPEG));
    await assertFails(uploadBytes(ref(storage('alice'), PATH), at, JPEG));
  });

  it('rejects files elsewhere under the account', async () => {
    await assertFails(
      uploadString(ref(storage('alice'), 'users/alice/other.jpg'), 'x', 'raw', JPEG),
    );
  });

  it('lets the owner delete a photo, and nobody else', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await uploadString(ref(ctx.storage(), PATH), 'x', 'raw', JPEG);
    });
    await assertFails(deleteObject(ref(storage('bob'), PATH)));
    await assertSucceeds(deleteObject(ref(storage('alice'), PATH)));
  });
});
