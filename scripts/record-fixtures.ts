/**
 * Re-record the quote fixtures from the live CoW API (read-only quote calls).
 * Run: npm run record
 * Each fixture keeps the request the SDK sent and the response it got.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseCli } from '../src/args.js'
import { getPreview } from '../src/preview.js'

const dir = fileURLToPath(new URL('../test/fixtures/', import.meta.url))
mkdirSync(dir, { recursive: true })

const cases: Record<string, string[]> = {
  'mainnet-sell': ['--chain', 'mainnet', '--sell', 'usdc', '--buy', 'wrapped', '--amount', '100'],
  'gnosis-buy': ['--chain', 'gnosis', '--sell', 'usdc', '--buy', 'wrapped', '--amount', '0.05', '--kind', 'buy'],
  'arbitrum-sell': ['--chain', 'arbitrum', '--sell', 'usdc', '--buy', 'wrapped', '--amount', '50'],
  'base-sell': ['--chain', 'base', '--sell', 'usdc', '--buy', 'wrapped', '--amount', '50'],
  'sepolia-sell': ['--chain', 'sepolia', '--sell', 'wrapped', '--buy', '0x0625aFB445C3B6B7B929342A04A22599fd5dBB59', '--buy-decimals', '18', '--amount', '0.01'],
  'mainnet-no-route': ['--chain', 'mainnet', '--sell', 'usdc', '--buy', '0x0000000000000000000000000000000000000001', '--buy-decimals', '18', '--amount', '10'],
}

const realFetch = globalThis.fetch
for (const [name, argv] of Object.entries(cases)) {
  let recorded: unknown = null
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const res = await realFetch(input, init)
    const body = await res.clone().json()
    recorded = {
      request: { url: String(input), method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : null },
      response: { status: res.status, body },
    }
    return res
  }) as typeof fetch
  const parsed = parseCli(argv)
  if (parsed.help) throw new Error('unexpected help')
  try {
    await getPreview(parsed.request)
  } catch (e) {
    console.log(`${name}: error as expected (${(e as Error).message})`)
  }
  writeFileSync(dir + name + '.json', JSON.stringify({ argv, ...(recorded as object) }, null, 2) + '\n')
  console.log(`recorded ${name}`)
}
