import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UsageError, parseCli } from '../src/args.js'
import { DUMMY_FROM } from '../src/preview.js'

const base = ['--chain', 'mainnet', '--sell', 'usdc', '--buy', 'wrapped', '--amount', '100']

test('defaults: sell, 50 bps, dummy from', () => {
  const p = parseCli(base)
  assert.ok(!p.help)
  if (p.help) return
  assert.equal(p.request.kind, 'sell')
  assert.equal(p.request.slippageBps, 50)
  assert.equal(p.request.from, DUMMY_FROM)
  assert.equal(p.request.sell.address, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  assert.equal(p.request.buy.symbol, 'WETH')
  assert.equal(p.json, false)
})

test('wrapped alias follows the chain', () => {
  const p = parseCli(['--chain', 'gnosis', '--sell', 'usdc', '--buy', 'wrapped', '--amount', '1'])
  if (p.help) throw new Error('help')
  assert.equal(p.request.buy.symbol, 'WXDAI')
})

test('help flag', () => {
  assert.deepEqual(parseCli(['--help']), { help: true })
})

test('address tokens need decimals', () => {
  assert.throws(
    () => parseCli(['--chain', 'base', '--sell', 'usdc', '--buy', '0x4200000000000000000000000000000000000006', '--amount', '1']),
    /needs its decimals/,
  )
})

test('rejects bad input with UsageError', () => {
  assert.throws(() => parseCli(['--chain', 'mainnet']), UsageError)
  assert.throws(() => parseCli([...base.slice(0, 1), 'solana', ...base.slice(2)]), /Unknown chain/)
  assert.throws(() => parseCli([...base, '--kind', 'swap']), /--kind/)
  assert.throws(() => parseCli([...base, '--from', '0x12']), /--from/)
  assert.throws(() => parseCli([...base, '--slippage-bps', '-5']), /--slippage-bps/)
  assert.throws(() => parseCli([...base, '--key', 'x']), UsageError)
  assert.throws(() => parseCli(['--chain', 'sepolia', '--sell', 'usdc', '--buy', 'wrapped', '--amount', '1']), /No usdc alias/)
  assert.throws(
    () => parseCli(['--chain', 'mainnet', '--sell', '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE', '--sell-decimals', '18', '--buy', 'usdc', '--amount', '1']),
    /native currency/,
  )
  assert.throws(() => parseCli(['--chain', 'mainnet', '--sell', 'usdc', '--buy', 'usdc', '--amount', '1']), /must differ/)
})
