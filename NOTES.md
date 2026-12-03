# Notes

## Real quote against the official CoW API

Recorded on 3 Dec 2026, 13:10 EET (Asia/Nicosia). These were read-only quote requests (`POST /api/v1/quote`) to the official CoW API host `https://api.cow.fi`, made by this tool through `@cowprotocol/cow-sdk` 10.0.0. No keys were used, nothing was signed, nothing was submitted, no approvals were made. The quote was requested for the dummy address `0x000000000000000000000000000000000000dEaD`.

Command:

```
node dist/cli.js --chain mainnet --sell usdc --buy wrapped --amount 100
```

Output:

```
CoW Protocol order preview (read-only)

Chain:        mainnet (1)
Kind:         sell
Quote for:    0x000000000000000000000000000000000000dEaD
Sell token:   0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 (USDC)
Buy token:    0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2 (WETH)

Sell (order amount)       100 USDC
Quoted before fees        100 USDC -> 0.067156681935781196 WETH
Network fee               1.567959 USDC (about 0.001052781942103595 WETH)
Protocol fee              2 bps (0.000013220779998735 WETH)
Slippage                  50 bps
Min out (after slippage)  0.065760225817610472 WETH

validTo:      1796298054 (2026-12-03T11:40:54.000Z)
App data:     0x7a9be5fa1a4871d1ab868ce280c335ad3a818c187e2af8ad063c63152707c8f6
              {"appCode":"cow-quote-preview","metadata":{"orderClass":{"orderClass":"market"},"quote":{"slippageBips":50},"utm":{"utmCampaign":"developer-cohort","utmContent":"","utmMedium":"cow-sdk@10.0.0","utmSource":"cowmunity","utmTerm":"js"}},"version":"1.16.0"}
Quote id:     4197457636  (quote expires 2026-12-03T11:12:51.237210717Z)

Nothing was signed, approved or submitted. This is a quote preview only.
```

The same command on Sepolia (testnet, WETH to the CoW test token, 0.01 WETH) with `--json`, at the same time:

```
node dist/cli.js --chain sepolia --sell wrapped --buy 0x0625aFB445C3B6B7B929342A04A22599fd5dBB59 --buy-decimals 18 --amount 0.01 --json
```

```json
{
  "note": "Nothing was signed, approved or submitted. This is a quote preview only.",
  "signed": false,
  "submitted": false,
  "chain": {
    "name": "sepolia",
    "id": 11155111
  },
  "kind": "sell",
  "from": "0x000000000000000000000000000000000000dEaD",
  "sellToken": {
    "address": "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14",
    "symbol": "WETH",
    "decimals": 18
  },
  "buyToken": {
    "address": "0x0625aFB445C3B6B7B929342A04A22599fd5dBB59",
    "symbol": "0x0625\u2026BB59",
    "decimals": 18
  },
  "sellAmount": {
    "raw": "10000000000000000",
    "formatted": "0.01",
    "symbol": "WETH"
  },
  "buyAmount": {
    "raw": "374638048642036934",
    "formatted": "0.374638048642036934",
    "symbol": "0x0625\u2026BB59"
  },
  "quotedBeforeFees": {
    "sell": {
      "raw": "10000000000000000",
      "formatted": "0.01",
      "symbol": "WETH"
    },
    "buy": {
      "raw": "377381114807606332",
      "formatted": "0.377381114807606332",
      "symbol": "0x0625\u2026BB59"
    }
  },
  "networkFee": {
    "inSellToken": {
      "raw": "22800900000000",
      "formatted": "0.0000228009",
      "symbol": "WETH"
    },
    "inBuyToken": {
      "raw": "860462906061675",
      "formatted": "0.000860462906061675",
      "symbol": "0x0625\u2026BB59"
    }
  },
  "protocolFee": {
    "bps": 0,
    "amount": {
      "raw": "0",
      "formatted": "0",
      "symbol": "0x0625\u2026BB59"
    }
  },
  "slippageBps": 50,
  "slippageAdjusted": {
    "label": "minimum received",
    "amount": {
      "raw": "374638048642036934",
      "formatted": "0.374638048642036934",
      "symbol": "0x0625\u2026BB59"
    }
  },
  "validTo": 1796298056,
  "validToIso": "2026-12-03T11:40:56.000Z",
  "appData": {
    "hash": "0x7a9be5fa1a4871d1ab868ce280c335ad3a818c187e2af8ad063c63152707c8f6",
    "json": "{\"appCode\":\"cow-quote-preview\",\"metadata\":{\"orderClass\":{\"orderClass\":\"market\"},\"quote\":{\"slippageBips\":50},\"utm\":{\"utmCampaign\":\"developer-cohort\",\"utmContent\":\"\",\"utmMedium\":\"cow-sdk@10.0.0\",\"utmSource\":\"cowmunity\",\"utmTerm\":\"js\"}},\"version\":\"1.16.0\"}"
  },
  "quote": {
    "id": 1806862,
    "expiresAt": "2026-12-03T11:12:56.105518668Z"
  }
}
```

Quotes move with the market. Running the command again gives different amounts and a new quote id.

## Chains and aliases checked

On 3 Dec 2026 at about 13:09 to 13:10 EET, one quote was fetched live on each of mainnet, Gnosis, Arbitrum, Base and Sepolia. The `usdc` alias (mainnet, Gnosis, Arbitrum, Base) and the `wrapped` alias (all five) each returned a quote. Those five quotes are the recorded fixtures in `test/fixtures/`, plus one no-route response (`mainnet-no-route.json`, HTTP 404 `NoLiquidity`). Re-record them with `npm run record`.

The app data the SDK builds includes `utm` fields that the SDK sets by itself (`utmSource: cowmunity`, `utmMedium: cow-sdk@10.0.0`). This tool does not change them. The app code is `cow-quote-preview`.

## Dependencies

- `@cowprotocol/cow-sdk` 10.0.0 (latest on npm on 3 Dec 2026; license `(MIT OR Apache-2.0)`).
- `@cowprotocol/sdk-viem-adapter` 1.0.0 and `viem` 2.58.8. The SDK needs a provider adapter to hash app data, even to quote. The adapter here has no signer, and its RPC transport throws on any call, so the tool cannot reach a node or a wallet.
- `cross-fetch` 3.x is a peer dependency of the SDK.

## Dependency advisories

The npm CLI advisory report on 3 Dec 2026 at 13:10 EET: 3 high severity findings, 0 critical, 0 moderate, 0 low. They are one chain:

- `ws` 8.0.0 to 8.22.2: memory exhaustion by unbounded automatic pong responses (GHSA-37g9-w4hg-h9qr). No fix available from npm.
- `viem` (pulls in `ws`) and `@cowprotocol/sdk-viem-adapter` (pulls in `viem`).

The same report shows the same 3 with `--omit=dev`. This tool uses viem only with a custom transport and never opens a WebSocket connection, so the `ws` server-side pong code path is not used. It is still listed here as found. It is not fixed. Run the npm CLI advisory report again when `viem` or `ws` ships an update.

## Tests

`npm test` runs 20 offline tests. They mock `fetch` with the recorded fixtures and fail on any request other than the quote call. One test scans `src/` for signing, approval and order-submission calls. Nothing in the test run touches the network.
