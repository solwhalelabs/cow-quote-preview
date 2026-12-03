# cow-quote-preview

A small command line tool that asks the CoW Protocol API for a quote and prints an order preview: amounts, fees, slippage-adjusted minimum out, `validTo` and the app data. It is written in TypeScript and uses the official CoW SDK, `@cowprotocol/cow-sdk`.

**Nothing is signed or submitted.** The tool has no wallet keys, no signer, no approvals and no order submission. It sends one quote request to the CoW API and prints the answer. The quote is made for a dummy address, or for an address you give with `--from`.

Not affiliated with or endorsed by CoW DAO. "CoW Protocol" and "CoW Swap" belong to their owners. The name here is descriptive: this tool previews quotes for CoW Protocol.

## What it prints

For a sell or buy of token A for token B on a chain you choose:

- the order amount, and the quote before fees
- the network fee (in the sell token and in the buy token) and the protocol fee
- the slippage you set, and the slippage-adjusted amount (minimum out for a sell, maximum in for a buy)
- `validTo` as a Unix time and as an ISO date
- the app data hash and the app data JSON the SDK built
- the quote id and when the quote expires
- a line saying nothing was signed, approved or submitted

Chains: `mainnet`, `gnosis`, `arbitrum`, `base`, `sepolia`.

## Install

Needs Node.js 20 or newer.

```
git clone https://github.com/solwhalelabs/cow-quote-preview.git
cd cow-quote-preview
npm install
npm run build
```

Run it with `node dist/cli.js ...`, or during development with `npm start -- ...`.

## Examples

Sell 100 USDC for the wrapped native token on Ethereum mainnet:

```
node dist/cli.js --chain mainnet --sell usdc --buy wrapped --amount 100
```

Buy exactly 0.05 of the wrapped native token on Gnosis Chain, paying in USDC, with 1% slippage:

```
node dist/cli.js --chain gnosis --sell usdc --buy wrapped --amount 0.05 --kind buy --slippage-bps 100
```

Use token addresses (decimals are required for addresses). This is WETH to the CoW test token on Sepolia, as JSON:

```
node dist/cli.js --chain sepolia --sell wrapped \
  --buy 0x0625aFB445C3B6B7B929342A04A22599fd5dBB59 --buy-decimals 18 \
  --amount 0.01 --json
```

Quote for a specific address instead of the dummy one:

```
node dist/cli.js --chain base --sell usdc --buy wrapped --amount 250 --from 0xYourAddress
```

A real recorded run is in [NOTES.md](NOTES.md).

## Options

| Option | Meaning |
| --- | --- |
| `--chain <name>` | `mainnet`, `gnosis`, `arbitrum`, `base` or `sepolia` |
| `--sell <token>` / `--buy <token>` | a token address, or the alias `usdc` or `wrapped` |
| `--amount <n>` | decimal amount, for example `100` or `0.25` |
| `--kind <sell\|buy>` | `sell` (default): the amount is the sell token amount. `buy`: the amount is the buy token amount |
| `--sell-decimals <n>` / `--buy-decimals <n>` | token decimals, needed when the token is an address |
| `--slippage-bps <n>` | slippage tolerance in basis points, default 50 |
| `--valid-for <seconds>` | order validity window, default is the SDK default (30 minutes) |
| `--from <address>` | address to quote for, default `0x000000000000000000000000000000000000dEaD` |
| `--json` | print JSON instead of text |

Aliases: `wrapped` is the chain's wrapped native token, taken from the SDK's own table (WETH, or WXDAI on Gnosis). `usdc` exists on mainnet, Gnosis, Arbitrum and Base only.

Exit codes: 0 for a quote, 1 if the API or SDK returned an error (for example no route), 2 for bad arguments.

## Tests

```
npm test
```

20 offline tests. They run against responses recorded from the CoW API, with `fetch` mocked, and fail on any request other than the quote call. One test scans `src/` for signing, approval and order-submission calls. `npm run record` re-records the fixtures from the live API.

CI (`.github/workflows/ci.yml`) runs typecheck, build and tests on the current Node LTS.

## Not checked

- **The quote is an estimate.** Nobody has placed this order. The price, fees and `validTo` can change before any order is signed, and the quote expires.
- **Balances and allowances.** The tool does not read your balance or whether CoW Protocol is approved to spend the sell token. The quote for the dummy address does not depend on either.
- **Token details.** Decimals for token addresses are taken from what you pass. The tool does not read them from the chain, and it does not check that an address is the token you meant. Check addresses yourself.
- **Native currency.** Selling or buying the chain's native currency (for example ETH) is not supported. Use the wrapped token.
- **Slippage.** Slippage is the value you give (default 50 bps). The tool does not use the SDK's automatic slippage suggestion.
- **Other order types.** Only a simple market order is previewed. No limit orders, partial fills, partner fees, cross-chain bridging or Solana.
- **Other chains.** Only the five chains above. The SDK lists more.
- **Dependency advisories.** The npm CLI advisory report shows 3 high findings, all one chain from `ws` through `viem`. See NOTES.md.
- **No review by CoW DAO.** The output is what the SDK computes from the API response. It has not been compared with CoW Swap's own screens.

## Credit

Built on `@cowprotocol/cow-sdk` and its documentation: https://docs.cow.fi/cow-protocol/reference/sdks/cow-sdk (SDK source: https://github.com/cowprotocol/cow-sdk).

## Licence

MIT. Copyright (c) 2026 SolWhale Labs. See [LICENSE](LICENSE).
