/** Convert a decimal string such as "12.5" to base units. Throws on bad input. */
export function parseUnits(value: string, decimals: number): bigint {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(value.trim())
  if (!m) throw new Error(`Invalid amount "${value}". Use a plain decimal number such as 100 or 0.25.`)
  const whole = m[1]
  const frac = m[2] ?? ''
  if (frac.length > decimals) {
    throw new Error(`Amount "${value}" has more than ${decimals} decimal places for this token.`)
  }
  const out = BigInt(whole + frac.padEnd(decimals, '0'))
  if (out === 0n) throw new Error('Amount must be greater than zero.')
  return out
}

/** Convert base units to a decimal string with trailing zeros removed. */
export function formatUnits(value: bigint, decimals: number): string {
  const neg = value < 0n
  const abs = neg ? -value : value
  const s = abs.toString().padStart(decimals + 1, '0')
  const whole = s.slice(0, s.length - decimals)
  const frac = s.slice(s.length - decimals).replace(/0+$/, '')
  return (neg ? '-' : '') + whole + (frac ? '.' + frac : '')
}
