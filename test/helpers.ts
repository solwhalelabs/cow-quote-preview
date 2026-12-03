import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseCli } from '../src/args.js'
import type { PreviewRequest } from '../src/preview.js'

export interface Fixture {
  argv: string[]
  request: { url: string; method: string; body: Record<string, unknown> }
  response: { status: number; body: any }
}

export function loadFixture(name: string): Fixture {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/${name}.json`, import.meta.url)), 'utf8'))
}

export function requestFor(argv: string[]): PreviewRequest {
  const p = parseCli(argv)
  if (p.help) throw new Error('unexpected help')
  return p.request
}

/** Replace global fetch with a recorded response. Any other call fails the test. */
export function mockFetch(fx: Fixture) {
  const calls: { url: string; method: string; body: any }[] = []
  const original = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
    if (url !== fx.request.url || method !== 'POST') throw new Error(`unexpected request: ${method} ${url}`)
    return new Response(JSON.stringify(fx.response.body), {
      status: fx.response.status,
      headers: { 'content-type': 'application/json' },
    })
  }) as typeof fetch
  return { calls, restore: () => void (globalThis.fetch = original) }
}
