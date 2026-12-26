// Spec 003, criterion 2.
import { MAX_NAME_LENGTH, validateName } from '../validateName';

describe('validateName', () => {
  it('returns the trimmed name', () => {
    expect(validateName('  Ana  ')).toBe('Ana');
    expect(validateName('Bench press')).toBe('Bench press');
  });

  it.each(['', ' ', '   ', '\t\n'])('rejects blank input %j', (name) => {
    expect(validateName(name)).toBeNull();
  });

  it('rejects names longer than the limit the rules enforce', () => {
    expect(validateName('a'.repeat(MAX_NAME_LENGTH))).toHaveLength(MAX_NAME_LENGTH);
    expect(validateName('a'.repeat(MAX_NAME_LENGTH + 1))).toBeNull();
  });
});
