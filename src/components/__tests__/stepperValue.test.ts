import { clamp, formatStepperValue, parseStepperInput, stepValue } from '../stepperValue';

describe('stepperValue', () => {
  it('clamps into the range', () => {
    expect(clamp(-1, 0, 500)).toBe(0);
    expect(clamp(501, 0, 500)).toBe(500);
    expect(clamp(42.5, 0, 500)).toBe(42.5);
  });

  it('parses "," and "." as the decimal separator (criterion 3)', () => {
    expect(parseStepperInput('12,5')).toBe(12.5);
    expect(parseStepperInput('12.5')).toBe(12.5);
    expect(parseStepperInput(' 7 ')).toBe(7);
  });

  it('returns null for text that is not a number yet', () => {
    expect(parseStepperInput('')).toBeNull();
    expect(parseStepperInput('abc')).toBeNull();
    expect(parseStepperInput('-')).toBeNull();
  });

  it('steps without floating-point drift and stays in range', () => {
    expect(stepValue(0.2, 0.1, 1, 0, 100)).toBe(0.3);
    expect(stepValue(0, 0.5, -1, 0, 500)).toBe(0);
    expect(stepValue(500, 0.5, 1, 0, 500)).toBe(500);
  });

  it('formats with the given number of decimals', () => {
    expect(formatStepperValue(12.5, 1)).toBe('12.5');
    expect(formatStepperValue(10, 0)).toBe('10');
  });
});
