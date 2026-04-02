import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { truncateAddress, formatTimestamp } from './formatting.js';

// --- Unit Tests ---

describe('truncateAddress', () => {
  it('returns first 6 + "..." + last 4 chars for a standard address', () => {
    const addr = '0xAbCd1234EF5678abcd';
    const result = truncateAddress(addr);
    expect(result).toBe('0xAbCd...abcd');
  });

  it('handles a full 42-char address correctly', () => {
    const addr = '0xDf4D9d48c776f19558F408490a10BA6eAC8B6ceE';
    const result = truncateAddress(addr);
    expect(result).toBe('0xDf4D...6ceE');
  });
});

describe('formatTimestamp', () => {
  it('formats epoch 0 as a non-empty string', () => {
    const result = formatTimestamp(0);
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });

  it('formats a known timestamp correctly', () => {
    // 2025-01-15 00:00:00 UTC = 1736899200
    // Result depends on local timezone, so just check structure
    const result = formatTimestamp(1736899200);
    expect(result).toMatch(/\w{3} \d{1,2}, \d{4} \d{2}:\d{2}/);
  });
});

// --- Property-Based Tests ---

// Feature: refugee-aid-dapp, Property 4: Address truncation preserves prefix and suffix
describe('Property 4: truncateAddress preserves prefix and suffix', () => {
  it('starts with first 6 chars and ends with last 4 chars for any 42-char address', () => {
    // **Validates: Requirements 1.2**
    fc.assert(
      fc.property(
        fc.hexaString({ minLength: 40, maxLength: 40 }).map(h => '0x' + h),
        (address) => {
          const result = truncateAddress(address);
          expect(result.startsWith(address.slice(0, 6))).toBe(true);
          expect(result.endsWith(address.slice(-4))).toBe(true);
          expect(result).toContain('...');
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: refugee-aid-dapp, Property 5: Timestamp formatting always produces a non-empty string
describe('Property 5: formatTimestamp always returns a non-empty string', () => {
  it('returns a non-empty string for any non-negative Unix timestamp', () => {
    // **Validates: Requirements 6.2**
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 2147483647 }),
        (unixSeconds) => {
          const result = formatTimestamp(unixSeconds);
          expect(typeof result).toBe('string');
          expect(result.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });
});
