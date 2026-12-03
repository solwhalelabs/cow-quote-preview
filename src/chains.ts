import { SupportedChainId } from '@cowprotocol/cow-sdk'

export interface ChainEntry {
  name: string
  id: SupportedChainId
  label: string
}

/** Chains this tool accepts. All five are listed as supported by @cowprotocol/cow-sdk 10.0.0. */
export const CHAINS: readonly ChainEntry[] = [
  { name: 'mainnet', id: SupportedChainId.MAINNET, label: 'Ethereum mainnet' },
  { name: 'gnosis', id: SupportedChainId.GNOSIS_CHAIN, label: 'Gnosis Chain' },
  { name: 'arbitrum', id: SupportedChainId.ARBITRUM_ONE, label: 'Arbitrum One' },
  { name: 'base', id: SupportedChainId.BASE, label: 'Base' },
  { name: 'sepolia', id: SupportedChainId.SEPOLIA, label: 'Sepolia testnet' },
]

export function resolveChain(name: string): ChainEntry {
  const key = name.trim().toLowerCase()
  const hit = CHAINS.find((c) => c.name === key || String(c.id) === key)
  if (!hit) {
    throw new Error(`Unknown chain "${name}". Choose one of: ${CHAINS.map((c) => c.name).join(', ')}.`)
  }
  return hit
}
