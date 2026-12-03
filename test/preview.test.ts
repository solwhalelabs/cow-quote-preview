import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { describeError, formatPreview, getPreview } from '../src/preview.js'
import { loadFixture, mockFetch, requestFor } from './helpers.js'

let restore: (() => void) | undefined
afterEach(() => restore?.())

async function run(name: string) {
  const fx = loadFixture(name)
  const m = mockFetch(fx)
  restore = m.restore
  const preview = await getPreview(requestFor(fx.argv))
  return { fx, m, preview }
}

test('mainnet sell: amounts, fee, min out, validTo, app data', async () => {
  const { fx, m, preview } = await run('mainnet-sell')
  const q = fx.response.body.quote
  // exactly one call, the read-only quote endpoint
  assert.equal(m.calls.length, 1)
  assert.equal(m.calls[0].url, 'https://api.cow.fi/mainnet/api/v1/quote')
  assert.equal(m.calls[0].method, 'POST')
  assert.equal(m.calls[0].body.sellAmountBeforeFee, '100000000')
  assert.equal(m.calls[0].body.from, '0x000000000000000000000000000000000000dEaD')

  assert.equal(preview.signed, false)
  assert.equal(preview.submitted, false)
  assert.equal(preview.kind, 'sell')
  assert.equal(preview.sellAmount.raw, '100000000')
  assert.equal(preview.sellAmount.formatted, '100')
  // network fee comes straight from the quote's feeAmount
  assert.equal(preview.networkFee.inSellToken.raw, q.feeAmount)
  // sell order: min out is below the quoted buy amount, by about the slippage
  const quoted = BigInt(q.buyAmount)
  const minOut = BigInt(preview.slippageAdjusted.amount.raw)
  assert.equal(preview.slippageAdjusted.label, 'minimum received')
  assert.ok(minOut < quoted)
  assert.ok(minOut * 10_000n >= quoted * 9_900n, 'min out is within 1% of the quote at 50 bps')
  assert.equal(preview.slippageBps, 50)
  // app data and validTo
  assert.match(preview.appData.hash, /^0x[0-9a-f]{64}$/)
  assert.equal(JSON.parse(preview.appData.json).appCode, 'cow-quote-preview')
  assert.equal(new Date(preview.validTo * 1000).toISOString(), preview.validToIso)
  const nowSec = Date.now() / 1000
  assert.ok(preview.validTo > nowSec && preview.validTo <= nowSec + 1800 + 60)
})

test('gnosis buy: exact buy amount, max paid', async () => {
  const { fx, m, preview } = await run('gnosis-buy')
  assert.equal(m.calls[0].url, 'https://api.cow.fi/xdai/api/v1/quote')
  assert.equal(m.calls[0].body.buyAmountAfterFee, '50000000000000000')
  assert.equal(preview.kind, 'buy')
  assert.equal(preview.buyAmount.formatted, '0.05')
  assert.equal(preview.buyToken.symbol, 'WXDAI')
  assert.equal(preview.slippageAdjusted.label, 'maximum paid')
  const quotedSell = BigInt(fx.response.body.quote.sellAmount) + BigInt(fx.response.body.quote.feeAmount)
  assert.ok(BigInt(preview.slippageAdjusted.amount.raw) > quotedSell - 1n)
  assert.match(formatPreview(preview), /Max in \(after slippage\)/)
})

for (const [name, url, symbol] of [
  ['arbitrum-sell', 'https://api.cow.fi/arbitrum_one/api/v1/quote', 'WETH'],
  ['base-sell', 'https://api.cow.fi/base/api/v1/quote', 'WETH'],
  ['sepolia-sell', 'https://api.cow.fi/sepolia/api/v1/quote', 'WETH'],
] as const) {
  test(`${name}: uses the right API host and prints a preview`, async () => {
    const { m, preview } = await run(name)
    assert.equal(m.calls.length, 1)
    assert.equal(m.calls[0].url, url)
    const text = formatPreview(preview)
    assert.match(text, /Nothing was signed, approved or submitted/)
    assert.match(text, /Min out \(after slippage\)/)
    assert.match(text, /validTo:/)
    assert.match(text, /App data:/)
    if (name !== 'sepolia-sell') assert.equal(preview.buyToken.symbol, symbol)
  })
}

test('JSON output has no signing data and states nothing was sent', async () => {
  const { preview } = await run('mainnet-sell')
  const parsed = JSON.parse(JSON.stringify(preview))
  assert.equal(parsed.signed, false)
  assert.equal(parsed.submitted, false)
  assert.ok(!('orderTypedData' in parsed) && !('signature' in parsed))
})

test('API error is reported and nothing else is called', async () => {
  const fx = loadFixture('mainnet-no-route')
  const m = mockFetch(fx)
  restore = m.restore
  await assert.rejects(getPreview(requestFor(fx.argv)), (e) => {
    assert.equal(describeError(e), 'NoLiquidity: no route found')
    return true
  })
  assert.equal(m.calls.length, 1)
})
