import { SupportedChainId, WRAPPED_NATIVE_CURRENCIES } from '@cowprotocol/cow-sdk'
import type { ChainEntry } from './chains.js'

export interface ResolvedToken {
  address: string
  decimals: number
  symbol: string
}

const ADDRESS = /^0x[0-9a-fA-F]{40}$/
export const NATIVE_SENTINEL = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'

/**
 * USDC addresses, checked by a live quote on each chain (see NOTES.md).
 * Sepolia has no alias: use an address and --sell-decimals / --buy-decimals.
 */
const USDC: Partial<Record<SupportedChainId, string>> = {
  [SupportedChainId.MAINNET]: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  [SupportedChainId.GNOSIS_CHAIN]: '0xDDAfbb505ad214D7b80b1f830fcCc89B60fb7A83',
  [SupportedChainId.ARBITRUM_ONE]: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
  [SupportedChainId.BASE]: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
}

/**
 * Turn a symbol alias or a 0x address into a token.
 * Aliases: `usdc` and `wrapped` (the chain's wrapped native token, from the SDK's own table).
 * For raw addresses the caller must pass decimals.
 */
export function resolveToken(input: string, chain: ChainEntry, decimals: number | undefined): ResolvedToken {
  const raw = input.trim()
  const lower = raw.toLowerCase()
  if (lower === 'usdc') {
    const address = USDC[chain.id]
    if (!address) throw new Error(`No usdc alias on ${chain.name}. Pass the token address and its decimals instead.`)
    return { address, decimals: 6, symbol: 'USDC' }
  }
  if (lower === 'wrapped') {
    const w = WRAPPED_NATIVE_CURRENCIES[chain.id]
    return { address: w.address, decimals: w.decimals, symbol: w.symbol ?? 'WRAPPED' }
  }
  if (!ADDRESS.test(raw)) {
    throw new Error(`Token "${input}" is not an address or a known alias (usdc, wrapped).`)
  }
  if (lower === NATIVE_SENTINEL) {
    throw new Error('Selling or buying the chain native currency is not supported here. Use the wrapped token (alias "wrapped").')
  }
  if (decimals === undefined) {
    throw new Error(`Token ${raw} needs its decimals. Pass --sell-decimals or --buy-decimals.`)
  }
  return { address: raw, decimals, symbol: raw.slice(0, 6) + '…' + raw.slice(-4) }
}
