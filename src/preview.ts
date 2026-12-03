import { OrderBookApi, OrderKind, TradingSdk, setGlobalAdapter } from '@cowprotocol/cow-sdk'
import { ViemAdapter } from '@cowprotocol/sdk-viem-adapter'
import { createPublicClient, custom } from 'viem'
import type { ChainEntry } from './chains.js'
import type { ResolvedToken } from './tokens.js'
import { formatUnits, parseUnits } from './units.js'

/** Quote-only owner. Any valid address works; it is never asked to sign or approve anything. */
export const DUMMY_FROM = '0x000000000000000000000000000000000000dEaD'
export const APP_CODE = 'cow-quote-preview'
export const NOTHING_SIGNED = 'Nothing was signed, approved or submitted. This is a quote preview only.'

export interface PreviewRequest {
  chain: ChainEntry
  kind: 'sell' | 'buy'
  sell: ResolvedToken
  buy: ResolvedToken
  /** Human amount of the sell token (kind sell) or the buy token (kind buy). */
  amount: string
  from: string
  slippageBps: number
  validForSeconds?: number
}

export interface Amount {
  raw: string
  formatted: string
  symbol: string
}

export interface Preview {
  note: string
  signed: false
  submitted: false
  chain: { name: string; id: number }
  kind: 'sell' | 'buy'
  from: string
  sellToken: { address: string; symbol: string; decimals: number }
  buyToken: { address: string; symbol: string; decimals: number }
  /** Sell order: the amount you give (fee included). Buy order: the most you would give after slippage. */
  sellAmount: Amount
  /** Sell order: the least you would get after slippage. Buy order: the exact amount you ask for. */
  buyAmount: Amount
  /** Quote before network cost, protocol fee and slippage. */
  quotedBeforeFees: { sell: Amount; buy: Amount }
  networkFee: { inSellToken: Amount; inBuyToken: Amount }
  protocolFee: { bps: number; amount: Amount }
  slippageBps: number
  /** Sell order: minimum buy amount. Buy order: maximum sell amount. */
  slippageAdjusted: { label: 'minimum received' | 'maximum paid'; amount: Amount }
  validTo: number
  validToIso: string
  appData: { hash: string; json: string }
  quote: { id: number | null; expiresAt: string | null }
}

function amt(raw: bigint | string, token: { decimals: number; symbol: string }): Amount {
  const b = BigInt(raw)
  return { raw: b.toString(), formatted: formatUnits(b, token.decimals), symbol: token.symbol }
}

let adapterReady = false
/**
 * The SDK needs an adapter for hashing app data. This one has no signer and its RPC
 * transport always throws, so the tool cannot reach a node or a wallet.
 */
function ensureAdapter(): void {
  if (adapterReady) return
  const provider = createPublicClient({
    transport: custom({
      request: async ({ method }) => {
        throw new Error(`RPC is disabled in this tool (${method})`)
      },
    }),
  })
  setGlobalAdapter(new ViemAdapter({ provider }))
  adapterReady = true
}

export async function getPreview(req: PreviewRequest): Promise<Preview> {
  ensureAdapter()
  const isSell = req.kind === 'sell'
  const amountToken = isSell ? req.sell : req.buy
  const base = parseUnits(req.amount, amountToken.decimals)

  const orderBookApi = new OrderBookApi({ chainId: req.chain.id })
  const sdk = new TradingSdk({ chainId: req.chain.id, appCode: APP_CODE }, { orderBookApi })
  const q = await sdk.getQuoteOnly({
    owner: req.from as `0x${string}`,
    kind: isSell ? OrderKind.SELL : OrderKind.BUY,
    sellToken: req.sell.address,
    sellTokenDecimals: req.sell.decimals,
    buyToken: req.buy.address,
    buyTokenDecimals: req.buy.decimals,
    amount: base.toString(),
    slippageBps: req.slippageBps,
    ...(req.validForSeconds ? { validFor: req.validForSeconds } : {}),
  })

  const c = q.amountsAndCosts
  const validTo = Number(q.orderToSign.validTo)
  const protocolFeeToken = isSell ? req.buy : req.sell
  const quote = q.quoteResponse

  return {
    note: NOTHING_SIGNED,
    signed: false,
    submitted: false,
    chain: { name: req.chain.name, id: req.chain.id },
    kind: req.kind,
    from: req.from,
    sellToken: { address: req.sell.address, symbol: req.sell.symbol, decimals: req.sell.decimals },
    buyToken: { address: req.buy.address, symbol: req.buy.symbol, decimals: req.buy.decimals },
    sellAmount: amt(c.amountsToSign.sellAmount, req.sell),
    buyAmount: amt(c.amountsToSign.buyAmount, req.buy),
    quotedBeforeFees: { sell: amt(c.beforeAllFees.sellAmount, req.sell), buy: amt(c.beforeAllFees.buyAmount, req.buy) },
    networkFee: {
      inSellToken: amt(c.costs.networkFee.amountInSellCurrency, req.sell),
      inBuyToken: amt(c.costs.networkFee.amountInBuyCurrency, req.buy),
    },
    protocolFee: { bps: Number(c.costs.protocolFee.bps), amount: amt(c.costs.protocolFee.amount, protocolFeeToken) },
    slippageBps: req.slippageBps,
    slippageAdjusted: isSell
      ? { label: 'minimum received', amount: amt(c.afterSlippage.buyAmount, req.buy) }
      : { label: 'maximum paid', amount: amt(c.afterSlippage.sellAmount, req.sell) },
    validTo,
    validToIso: new Date(validTo * 1000).toISOString(),
    appData: { hash: q.appDataInfo.appDataKeccak256, json: q.appDataInfo.fullAppData },
    quote: { id: quote.id ?? null, expiresAt: quote.expiration ?? null },
  }
}

/** Turn an SDK or API error into one readable line. */
export function describeError(e: unknown): string {
  const body = (e as { body?: { errorType?: string; description?: string } } | null)?.body
  if (body && typeof body === 'object' && (body.errorType || body.description)) {
    return [body.errorType, body.description].filter(Boolean).join(': ')
  }
  return e instanceof Error ? e.message : String(e)
}

const money = (a: Amount) => `${a.formatted} ${a.symbol}`

const tokenLine = (t: { symbol: string; address: string }) =>
  t.symbol.includes('…') ? t.address : `${t.address} (${t.symbol})`

export function formatPreview(p: Preview): string {
  const isSell = p.kind === 'sell'
  const row = (label: string, value: string) => `${label.padEnd(26)}${value}`
  const lines = [
    'CoW Protocol order preview (read-only)',
    '',
    `Chain:        ${p.chain.name} (${p.chain.id})`,
    `Kind:         ${p.kind}`,
    `Quote for:    ${p.from}`,
    `Sell token:   ${tokenLine(p.sellToken)}`,
    `Buy token:    ${tokenLine(p.buyToken)}`,
    '',
    isSell ? row('Sell (order amount)', money(p.sellAmount)) : row('Buy (exact amount)', money(p.buyAmount)),
    row('Quoted before fees', `${money(p.quotedBeforeFees.sell)} -> ${money(p.quotedBeforeFees.buy)}`),
    row('Network fee', `${money(p.networkFee.inSellToken)} (about ${money(p.networkFee.inBuyToken)})`),
    row('Protocol fee', `${p.protocolFee.bps} bps (${money(p.protocolFee.amount)})`),
    row('Slippage', `${p.slippageBps} bps`),
    row(isSell ? 'Min out (after slippage)' : 'Max in (after slippage)', money(p.slippageAdjusted.amount)),
    '',
    `validTo:      ${p.validTo} (${p.validToIso})`,
    `App data:     ${p.appData.hash}`,
    `              ${p.appData.json}`,
    `Quote id:     ${p.quote.id ?? 'n/a'}${p.quote.expiresAt ? `  (quote expires ${p.quote.expiresAt})` : ''}`,
    '',
    p.note,
  ]
  return lines.join('\n')
}
