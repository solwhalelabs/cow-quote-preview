#!/usr/bin/env node
import { UsageError, USAGE, parseCli } from './args.js'
import { describeError, formatPreview, getPreview } from './preview.js'

async function main(): Promise<number> {
  let parsed
  try {
    parsed = parseCli(process.argv.slice(2))
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`Error: ${e.message}\n\n${USAGE}`)
      return 2
    }
    throw e
  }
  if (parsed.help) {
    process.stdout.write(USAGE)
    return 0
  }
  try {
    const preview = await getPreview(parsed.request)
    process.stdout.write((parsed.json ? JSON.stringify(preview, null, 2) : formatPreview(preview)) + '\n')
    return 0
  } catch (e) {
    process.stderr.write(`Quote failed: ${describeError(e)}\nNothing was signed or submitted.\n`)
    return 1
  }
}

main().then((code) => {
  process.exitCode = code
})
