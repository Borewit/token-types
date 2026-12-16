// Test that tokens never access bytes outside the provided Uint8Array view.

import type { IToken } from '@tokenizer/token';
import * as Token from '../lib/index.js';

const FILL = 0x11;
const VIEW_OFFSET = 4;

/**
 * Create a view which is one byte too short for the token, on top of a larger buffer.
 */
function shortView(len: number): { backing: Uint8Array; view: Uint8Array } {
  const backing = new Uint8Array(32).fill(FILL);
  return { backing, view: backing.subarray(VIEW_OFFSET, VIEW_OFFSET + len - 1) };
}

const numberTokens: [string, IToken<number>][] = [
  ['UINT8', Token.UINT8],
  ['UINT16_LE', Token.UINT16_LE],
  ['UINT16_BE', Token.UINT16_BE],
  ['UINT24_LE', Token.UINT24_LE],
  ['UINT24_BE', Token.UINT24_BE],
  ['UINT32_LE', Token.UINT32_LE],
  ['UINT32_BE', Token.UINT32_BE],
  ['INT8', Token.INT8],
  ['INT16_LE', Token.INT16_LE],
  ['INT16_BE', Token.INT16_BE],
  ['INT24_LE', Token.INT24_LE],
  ['INT24_BE', Token.INT24_BE],
  ['INT32_LE', Token.INT32_LE],
  ['INT32_BE', Token.INT32_BE],
  ['Float16_LE', Token.Float16_LE],
  ['Float16_BE', Token.Float16_BE],
  ['Float32_LE', Token.Float32_LE],
  ['Float32_BE', Token.Float32_BE],
  ['Float64_LE', Token.Float64_LE],
  ['Float64_BE', Token.Float64_BE],
  ['Float80_LE', Token.Float80_LE],
  ['Float80_BE', Token.Float80_BE]
];

const bigintTokens: [string, IToken<bigint>][] = [
  ['UINT64_LE', Token.UINT64_LE],
  ['UINT64_BE', Token.UINT64_BE],
  ['INT64_LE', Token.INT64_LE],
  ['INT64_BE', Token.INT64_BE]
];

function checkPut<T>(token: IToken<T>, value: T): void {
  const { backing, view } = shortView(token.len);
  expect(() => token.put(view, 0, value)).toThrow(RangeError);

  // Bytes surrounding the view must be untouched
  const end = VIEW_OFFSET + view.length;
  const outside = [...backing.subarray(0, VIEW_OFFSET), ...backing.subarray(end)];
  expect(outside.every(byte => byte === FILL)).toBe(true);
}

describe('View bounds', () => {
  describe('put should not write outside the view', () => {
    it.each(numberTokens)('%s', (_name, token) => {
      checkPut(token, 1);
    });

    it.each(bigintTokens)('%s', (_name, token) => {
      checkPut(token, BigInt(1));
    });
  });

  describe('get should not read outside the view', () => {
    // Float16 is decoded by ieee754, which indexes the view directly and does not throw
    const throwingTokens = [...numberTokens, ...bigintTokens].filter(([name]) => !name.startsWith('Float16'));

    it.each(throwingTokens)('%s', (_name, token) => {
      const { view } = shortView(token.len);
      expect(() => token.get(view, 0)).toThrow(RangeError);
    });
  });

  it('should access a view with a byte offset', () => {
    const backing = new Uint8Array(32).fill(FILL);
    const view = backing.subarray(VIEW_OFFSET, VIEW_OFFSET + Token.Float80_BE.len);
    expect(Token.Float80_BE.put(view, 0, 44100)).toBe(10);
    expect(Token.Float80_BE.get(view, 0)).toBe(44100);
    expect(backing[VIEW_OFFSET - 1]).toBe(FILL);
    expect(backing[VIEW_OFFSET + 10]).toBe(FILL);
  });
});
