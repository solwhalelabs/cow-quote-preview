import { parseArgs } from 'node:util'
import { CHAINS, resolveChain } from './chains.js'
import { DUMMY_FROM, type PreviewRequest } from './preview.js'
import { resolveToken } from './tokens.js'

export const USAGE = `cow-quote-preview: fetch a CoW Protocol quote and print an order preview.
Read-only. No keys, no signing, no approvals, no order submission.

Usage:
  cow-quote-preview --chain <name> --sell <token> --buy <token> --amount <n> [options]

Required:
  --chain <name>          ${CHAINS.map((c) => c.name).join(' | ')}
  --sell <token>          token address, or alias: usdc, wrapped
  --buy <token>           token address, or alias: usdc, wrapped
  --amount <n>            decimal amount, e.g. 100 or 0.25

Options:
  --kind <sell|buy>       sell (default): --amount is the sell token amount
                          buy: --amount is the buy token amount
  --sell-decimals <n>     needed when --sell is an address
  --buy-decimals <n>      needed when --buy is an address
  --slippage-bps <n>      slippage tolerance in basis points (default 50)
  --valid-for <seconds>   order validity window (default: SDK default, 30 minutes)
  --from <address>        address to quote for (default: a dummy address)
  --json                  print JSON instead of text
  -h, --help              show this help
`

export class UsageError extends Error {}

export type Parsed = { help: true } | { help: false; json: boolean; request: PreviewRequest }

function int(name: string, v: string | undefined, min: number, max: number): number | undefined {
  if (v === undefined) return undefined
  if (!/^\d+$/.test(v) || Number(v) < min || Number(v) > max) {
    throw new UsageError(`${name} must be a whole number from ${min} to ${max}.`)
  }
  return Number(v)
}

export function parseCli(argv: string[]): Parsed {
  let values
  try {
    ;({ values } = parseArgs({
      args: argv,
      options: {
        chain: { type: 'string' },
        sell: { type: 'string' },
        buy: { type: 'string' },
        amount: { type: 'string' },
        kind: { type: 'string' },
        'sell-decimals': { type: 'string' },
        'buy-decimals': { type: 'string' },
        'slippage-bps': { type: 'string' },
        'valid-for': { type: 'string' },
        from: { type: 'string' },
        json: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
      allowPositionals: false,
    }))
  } catch (e) {
    throw new UsageError((e as Error).message)
  }
  if (values.help) return { help: true }

  for (const k of ['chain', 'sell', 'buy', 'amount'] as const) {
    if (!values[k]) throw new UsageError(`Missing --${k}.`)
  }
  const kind = values.kind ?? 'sell'
  if (kind !== 'sell' && kind !== 'buy') throw new UsageError('--kind must be sell or buy.')
  const from = values.from ?? DUMMY_FROM
  if (!/^0x[0-9a-fA-F]{40}$/.test(from)) throw new UsageError('--from must be a 0x address (40 hex characters).')

  try {
    const chain = resolveChain(values.chain!)
    const sell = resolveToken(values.sell!, chain, int('--sell-decimals', values['sell-decimals'], 0, 36))
    const buy = resolveToken(values.buy!, chain, int('--buy-decimals', values['buy-decimals'], 0, 36))
    if (sell.address.toLowerCase() === buy.address.toLowerCase()) {
      throw new UsageError('Sell and buy tokens must differ.')
    }
    return {
      help: false,
      json: Boolean(values.json),
      request: {
        chain,
        kind,
        sell,
        buy,
        amount: values.amount!,
        from,
        slippageBps: int('--slippage-bps', values['slippage-bps'], 0, 10000) ?? 50,
        validForSeconds: int('--valid-for', values['valid-for'], 60, 31_536_000),
      },
    }
  } catch (e) {
    if (e instanceof UsageError) throw e
    throw new UsageError((e as Error).message)
  }
}
