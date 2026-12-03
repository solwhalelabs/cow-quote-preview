import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const cli = (args: string[]) =>
  spawnSync(process.execPath, ['--import', 'tsx', 'src/cli.ts', ...args], { cwd: root, encoding: 'utf8' })

test('--help exits 0 and says read-only', () => {
  const r = cli(['--help'])
  assert.equal(r.status, 0)
  assert.match(r.stdout, /Read-only\. No keys, no signing/)
})

test('missing arguments exit 2 with usage on stderr', () => {
  const r = cli(['--chain', 'mainnet'])
  assert.equal(r.status, 2)
  assert.match(r.stderr, /Missing --sell/)
})

test('unknown chain exits 2 before any network call', () => {
  const r = cli(['--chain', 'nowhere', '--sell', 'usdc', '--buy', 'wrapped', '--amount', '1'])
  assert.equal(r.status, 2)
  assert.match(r.stderr, /Unknown chain/)
})

test('source has no signing, approval or order-submission calls', () => {
  const forbidden = /privateKey|private-key|PRIVATE_KEY|signTypedData|signMessage|sendOrder|postSwapOrder|postLimitOrder|postSignedOrder|approveCowProtocol|\.approve\(|sendTransaction|writeContract|walletClient|mnemonic/
  const dir = root + 'src/'
  for (const f of readdirSync(dir)) {
    assert.doesNotMatch(readFileSync(dir + f, 'utf8'), forbidden, `${f} must not sign, approve or submit`)
  }
})

test('package.json does not set "private"', () => {
  const pkg = JSON.parse(readFileSync(root + 'package.json', 'utf8'))
  assert.ok(!('private' in pkg))
  assert.equal(pkg.license, 'MIT')
})
