import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { validateName, validateCountry, validateAidType, validateRefugeeId } from './validation.js';

// --- Unit Tests ---

describe('validateName - unit tests', () => {
  it('rejects empty string', () => {
    expect(validateName('')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects single space', () => {
    expect(validateName(' ')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects tab-only', () => {
    expect(validateName('\t')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('accepts "John"', () => {
    expect(validateName('John')).toEqual({ valid: true, error: null });
  });
});

describe('validateCountry - unit tests', () => {
  it('rejects empty string', () => {
    expect(validateCountry('')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects single space', () => {
    expect(validateCountry(' ')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects tab-only', () => {
    expect(validateCountry('\t')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('accepts "Syria"', () => {
    expect(validateCountry('Syria')).toEqual({ valid: true, error: null });
  });
});

describe('validateAidType - unit tests', () => {
  it('rejects empty string', () => {
    expect(validateAidType('')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects single space', () => {
    expect(validateAidType(' ')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects tab-only', () => {
    expect(validateAidType('\t')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('accepts "Food"', () => {
    expect(validateAidType('Food')).toEqual({ valid: true, error: null });
  });
});

describe('validateRefugeeId - unit tests', () => {
  it('rejects "0"', () => {
    expect(validateRefugeeId('0')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects "-1"', () => {
    expect(validateRefugeeId('-1')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects "1.5"', () => {
    expect(validateRefugeeId('1.5')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects "abc"', () => {
    expect(validateRefugeeId('abc')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('rejects empty string', () => {
    expect(validateRefugeeId('')).toEqual({ valid: false, error: expect.any(String) });
  });
  it('accepts "1"', () => {
    expect(validateRefugeeId('1')).toEqual({ valid: true, error: null });
  });
  it('accepts "100"', () => {
    expect(validateRefugeeId('100')).toEqual({ valid: true, error: null });
  });
});

// --- Property-Based Tests ---

/**
 * Property 1: Non-empty string validation rejects whitespace-only inputs
 * Validates: Requirements 10.1, 10.2, 10.4
 */
describe('Property 1: Whitespace-only strings are rejected by all text validators', () => {
  it('validateName rejects whitespace-only strings', () => {
    fc.assert(
      fc.property(
        fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { minLength: 1 }),
        (s) => {
          expect(validateName(s)).toMatchObject({ valid: false });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('validateCountry rejects whitespace-only strings', () => {
    fc.assert(
      fc.property(
        fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { minLength: 1 }),
        (s) => {
          expect(validateCountry(s)).toMatchObject({ valid: false });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('validateAidType rejects whitespace-only strings', () => {
    fc.assert(
      fc.property(
        fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { minLength: 1 }),
        (s) => {
          expect(validateAidType(s)).toMatchObject({ valid: false });
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Property 2: Non-empty string validation accepts valid strings
 * Validates: Requirements 10.1, 10.2, 10.4
 */
describe('Property 2: Valid non-whitespace strings are accepted by text validators', () => {
  it('validateName accepts valid strings', () => {
    fc.assert(
      fc.property(
        fc.string().filter(s => s.trim().length > 0),
        (s) => {
          expect(validateName(s)).toEqual({ valid: true, error: null });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('validateCountry accepts valid strings', () => {
    fc.assert(
      fc.property(
        fc.string().filter(s => s.trim().length > 0),
        (s) => {
          expect(validateCountry(s)).toEqual({ valid: true, error: null });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('validateAidType accepts valid strings', () => {
    fc.assert(
      fc.property(
        fc.string().filter(s => s.trim().length > 0),
        (s) => {
          expect(validateAidType(s)).toEqual({ valid: true, error: null });
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Property 3: Refugee ID validation accepts only positive integers
 * Validates: Requirements 10.3
 */
describe('Property 3: Refugee ID validation accepts only positive integers', () => {
  it('accepts positive integer strings', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1 }).map(n => String(n)),
        (s) => {
          expect(validateRefugeeId(s)).toMatchObject({ valid: true });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('rejects invalid ID values', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant('0'),
          fc.constant('-1'),
          fc.constant('1.5'),
          fc.constant('abc'),
          fc.constant('')
        ),
        (s) => {
          expect(validateRefugeeId(s)).toMatchObject({ valid: false });
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Property 7: Validation result structure invariant
 * Validates: Requirements 10.1, 10.2, 10.3, 10.4
 */
describe('Property 7: Validation result structure invariant', () => {
  const validators = [validateName, validateCountry, validateAidType, validateRefugeeId];
  const validatorNames = ['validateName', 'validateCountry', 'validateAidType', 'validateRefugeeId'];

  validators.forEach((validator, i) => {
    it(`${validatorNames[i]} always returns a result with boolean valid field and correct error`, () => {
      fc.assert(
        fc.property(
          fc.string(),
          (s) => {
            const result = validator(s);
            expect(typeof result.valid).toBe('boolean');
            if (result.valid) {
              expect(result.error).toBeNull();
            } else {
              expect(typeof result.error).toBe('string');
              expect(result.error.length).toBeGreaterThan(0);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
