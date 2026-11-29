import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Layout guard: the vertical divider before the scope tabs must be hidden on phones
// (below sm), otherwise it shows as a stray line when the filter chips wrap.
describe('OrdersPage scope divider', () => {
  it('is hidden below the sm breakpoint', () => {
    const src = readFileSync(join(__dirname, 'OrdersPage.tsx'), 'utf8')
    const match = src.match(/<span className="([^"]*w-px[^"]*)" aria-hidden="true" \/>\s*<div role="group" aria-label=\{t\('orders\.live\.views'\)\}/)
    expect(match).not.toBeNull()
    const classes = match![1].split(/\s+/)
    expect(classes).toContain('hidden')
    expect(classes).toContain('sm:block')
  })
})
