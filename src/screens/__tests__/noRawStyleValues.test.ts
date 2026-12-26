// Spec 002, criterion 1: screen code uses tokens only — no raw colors and
// no numeric spacing / font-size literals.
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..');
const dirs = ['screens', 'navigation'].map((d) => join(root, d));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === '__tests__') return [];
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
const RAW_SIZE =
  /\b(padding\w*|margin\w*|gap|rowGap|columnGap|fontSize|lineHeight|borderRadius)\s*:\s*-?\d/;

export function violations(source: string): string[] {
  return source
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .filter((line) => RAW_COLOR.test(line) || RAW_SIZE.test(line));
}

describe('screens use design tokens only (criterion 1)', () => {
  it('detects raw values (self-check)', () => {
    expect(violations("  color: '#ff0000',")).toHaveLength(1);
    expect(violations('  padding: 12,')).toHaveLength(1);
    expect(violations('  fontSize: 15,')).toHaveLength(1);
    expect(violations('  backgroundColor: rgba(0,0,0,0.1),')).toHaveLength(1);
    expect(violations('  padding: spacing.md,')).toHaveLength(0);
    expect(violations('  // fontSize: 12 in a comment')).toHaveLength(0);
  });

  const all = dirs.flatMap(files);

  it('finds the screen files', () => {
    expect(all.length).toBeGreaterThan(0);
  });

  it.each(all.map((f) => [f.slice(root.length + 1), f]))('%s has no raw values', (_rel, f) => {
    expect(violations(readFileSync(f as string, 'utf8'))).toEqual([]);
  });
});
