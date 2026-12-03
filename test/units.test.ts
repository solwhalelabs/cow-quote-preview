import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatUnits, parseUnits } from '../src/units.js'

test('parseUnits converts decimals to base units', () => {
  assert.equal(parseUnits('100', 6), 100_000_000n)
  assert.equal(parseUnits('0.05', 18), 50_000_000_000_000_000n)
  assert.equal(parseUnits('1.234567', 6), 1_234_567n)
})

test('parseUnits rejects bad input', () => {
  assert.throws(() => parseUnits('1.1234567', 6), /decimal places/)
  assert.throws(() => parseUnits('-1', 6), /Invalid amount/)
  assert.throws(() => parseUnits('1e3', 6), /Invalid amount/)
  assert.throws(() => parseUnits('abc', 6), /Invalid amount/)
  assert.throws(() => parseUnits('0', 6), /greater than zero/)
})

test('formatUnits trims trailing zeros', () => {
  assert.equal(formatUnits(100_000_000n, 6), '100')
  assert.equal(formatUnits(1_500_000n, 6), '1.5')
  assert.equal(formatUnits(2n, 6), '0.000002')
  assert.equal(formatUnits(0n, 18), '0')
})
