// Spec 009, criterion 5: the privacy policy describes the Expo + Firebase
// app before App Store submission (both copies: site/ and legal/).
import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..', '..');
const copies = ['site/privacy-policy.html', 'legal/privacy-policy.html'];

describe.each(copies)('%s', (file) => {
  const html = readFileSync(join(root, file), 'utf8');
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  it('names Firebase (Google) as the processor, not Supabase', () => {
    expect(text).not.toMatch(/Supabase/);
    expect(text).toMatch(/Firebase/);
    expect(text).toMatch(/Google/);
  });

  it('describes sign-in with Google, Apple or email, now required', () => {
    expect(text).toMatch(/Sign in with Apple/);
    expect(text).toMatch(/Google/);
    expect(text).toMatch(/email and password/);
    expect(text).not.toMatch(/Apple's on-device database/);
  });

  it('covers profile photos and how to delete the account in the new app', () => {
    expect(text).toMatch(/photo/i);
    expect(text).toMatch(/Account → Delete account/);
  });
});
