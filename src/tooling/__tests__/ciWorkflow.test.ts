// Spec 011, criterion 5: CI reads no secret and never contacts a real
// Firebase project.
import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..', '..');
const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
const code = workflow
  .split('\n')
  .filter((line) => !line.trim().startsWith('#'))
  .join('\n');
const pkg = require('../../../package.json');

describe('CI workflow (spec 011)', () => {
  it('reads no secrets and only has a read-only token', () => {
    expect(code).not.toMatch(/\$\{\{\s*secrets\./);
    expect(code).toMatch(/permissions:\s*\n\s*contents: read/);
  });

  it('only ever names demo- Firebase projects (emulator only)', () => {
    const projects = [
      ...code.matchAll(/FIREBASE_PROJECT_ID:\s*(\S+)/g),
      ...pkg.scripts['test:rules'].matchAll(/--project\s+(\S+)/g),
    ].map((m) => m[1]);
    expect(projects.length).toBeGreaterThan(0);
    for (const id of projects) expect(id).toMatch(/^demo-/);
  });

  it('runs the rules suite through the emulator script', () => {
    expect(code).toMatch(/npm run test:rules/);
  });
});
